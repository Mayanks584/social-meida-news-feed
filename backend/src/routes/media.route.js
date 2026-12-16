import { Router } from "express";
import { ApiError } from "../utils/apierror.js";
import { asynchandler } from "../utils/asynchandler.js";
import {
  getMediaStat,
  getMediaStream,
  isSafeObjectKey,
  resolveContentType,
} from "../utils/minio.js";

const router = Router();

export function parseRangeHeader(rangeHeader, totalSize) {
  if (!rangeHeader || typeof rangeHeader !== "string") {
    return { isRange: false };
  }

  const trimmed = rangeHeader.trim();
  if (!/^bytes=/i.test(trimmed)) {
    return { isRange: false };
  }

  const match = trimmed.match(/^bytes=(\d*)-(\d*)$/i);
  if (!match) {
    return { isRange: true, invalid: true };
  }

  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") {
    return { isRange: true, invalid: true };
  }

  if (!Number.isFinite(totalSize) || totalSize <= 0) {
    return { isRange: true, invalid: true };
  }

  if (rawStart === "") {
    const suffixLength = Number.parseInt(rawEnd, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
      return { isRange: true, invalid: true };
    }
    const start = Math.max(0, totalSize - suffixLength);
    const end = totalSize - 1;
    return {
      isRange: true,
      invalid: false,
      start,
      end,
      length: end - start + 1,
    };
  }

  const start = Number.parseInt(rawStart, 10);
  let end = rawEnd === "" ? totalSize - 1 : Number.parseInt(rawEnd, 10);

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start >= totalSize ||
    start > end
  ) {
    return { isRange: true, invalid: true };
  }

  if (end >= totalSize) {
    end = totalSize - 1;
  }

  return {
    isRange: true,
    invalid: false,
    start,
    end,
    length: end - start + 1,
  };
}

function isNotFoundError(err) {
  const code = String(err?.code || "").toLowerCase();
  const status = err?.httpStatusCode || err?.statusCode || err?.statuscode;
  return (
    code === "nosuchkey" ||
    code === "notfound" ||
    code === "nosuchbucket" ||
    status === 404
  );
}

function extractKeyFromParams(req) {
  const rawParam = req.params?.key;
  const segments = Array.isArray(rawParam)
    ? rawParam
    : typeof rawParam === "string" && rawParam.length > 0
      ? [rawParam]
      : [];

  if (segments.length === 0) {
    throw new ApiError(400, "Media key is required");
  }

  const key = segments.join("/");
  if (!isSafeObjectKey(key)) {
    throw new ApiError(400, "Invalid media path");
  }

  return key;
}

function pipeMediaStream(stream, res, next) {
  const destroyStream = () => {
    if (typeof stream?.destroy === "function" && !stream.destroyed) {
      stream.destroy();
    }
  };

  res.on("close", () => {
    if (!res.writableEnded) {
      destroyStream();
    }
  });

  stream.on("error", (err) => {
    if (!res.headersSent) {
      if (isNotFoundError(err)) {
        return next(new ApiError(404, "Media not found"));
      }
      return next(err);
    }
    res.destroy(err);
  });

  stream.pipe(res);
}

const serveMediaHandler = asynchandler(async (req, res, next) => {
  const key = extractKeyFromParams(req);

  let stat;
  try {
    stat = await getMediaStat(key);
  } catch (err) {
    if (isNotFoundError(err)) {
      throw new ApiError(404, "Media not found");
    }
    throw err;
  }

  const totalSize = Number(stat?.size ?? 0);
  const rawMetaContentType =
    stat?.metaData?.["content-type"] || stat?.metaData?.["Content-Type"];
  const contentType = resolveContentType(rawMetaContentType, key);
  const etag = stat?.etag
    ? stat.etag.startsWith('"')
      ? stat.etag
      : `"${stat.etag}"`
    : null;

  const parsedRange = parseRangeHeader(req.headers.range, totalSize);
  if (parsedRange.isRange && parsedRange.invalid) {
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Range", `bytes */${totalSize}`);
    return res.status(416).end();
  }

  const applyCommonHeaders = () => {
    res.setHeader("Content-Type", contentType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    if (etag) {
      res.setHeader("ETag", etag);
    }
  };

  if (req.method === "HEAD") {
    applyCommonHeaders();
    if (parsedRange.isRange) {
      res.status(206);
      res.setHeader(
        "Content-Range",
        `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`
      );
      res.setHeader("Content-Length", String(parsedRange.length));
    } else {
      res.status(200);
      res.setHeader("Content-Length", String(totalSize));
    }
    return res.end();
  }

  let stream;
  try {
    stream = parsedRange.isRange
      ? await getMediaStream(key, parsedRange.start, parsedRange.length)
      : await getMediaStream(key);
  } catch (err) {
    if (isNotFoundError(err)) {
      throw new ApiError(404, "Media not found");
    }
    throw err;
  }

  applyCommonHeaders();
  if (parsedRange.isRange) {
    res.status(206);
    res.setHeader(
      "Content-Range",
      `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`
    );
    res.setHeader("Content-Length", String(parsedRange.length));
  } else {
    res.status(200);
    res.setHeader("Content-Length", String(totalSize));
  }

  return pipeMediaStream(stream, res, next);
});

router.get("/{*key}", serveMediaHandler);

export default router;
