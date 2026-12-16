import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as Minio from "minio";

const DEFAULT_MEDIA_BASE_URL = "/api/v1/media";
const DEFAULT_BUCKET = "newsfeed-media";

const MIME_EXTENSION_MAP = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
  "video/mp4v-es": ".m4v",
  "video/ogg": ".ogg",
  "video/x-matroska": ".mkv",
  "video/mpeg": ".mpeg",
  "video/x-msvideo": ".avi",
  "video/3gpp": ".3gp",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
  "image/bmp": ".bmp",
  "image/tiff": ".tiff",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

const EXTENSION_MIME_MAP = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".ogg": "video/ogg",
  ".ogv": "video/ogg",
  ".mkv": "video/x-matroska",
  ".mpeg": "video/mpeg",
  ".mpg": "video/mpeg",
  ".avi": "video/x-msvideo",
  ".3gp": "video/3gpp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".heic": "image/heic",
  ".heif": "image/heif",
};

let cachedClient = null;
let cachedConfigSignature = "";
let customClientOverride = null;
const bucketInitPromises = new Map();

function normalizeEndpoint(rawEndpoint) {
  const cleaned = String(rawEndpoint || "127.0.0.1")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  return cleaned || "127.0.0.1";
}

function normalizeMimeType(mimetype) {
  if (typeof mimetype !== "string") return "";
  return mimetype.split(";")[0].trim().toLowerCase();
}

export function getMinioConfig() {
  const endPoint = normalizeEndpoint(process.env.MINIO_ENDPOINT);
  const parsedPort = Number.parseInt(process.env.MINIO_PORT || "9000", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 9000;
  const useSSL =
    String(process.env.MINIO_USE_SSL || "false")
      .trim()
      .toLowerCase() === "true";
  const accessKey =
    process.env.MINIO_ACCESS_KEY || process.env.MINIO_ROOT_USER || "";
  const secretKey =
    process.env.MINIO_SECRET_KEY || process.env.MINIO_ROOT_PASSWORD || "";
  const bucket =
    (process.env.MINIO_BUCKET || DEFAULT_BUCKET).trim() || DEFAULT_BUCKET;

  return {
    endPoint,
    port,
    useSSL,
    accessKey,
    secretKey,
    bucket,
  };
}

export function getBucketName() {
  return getMinioConfig().bucket;
}

export function getMinioClient() {
  if (customClientOverride) {
    return customClientOverride;
  }

  const config = getMinioConfig();
  const signature = JSON.stringify({
    endPoint: config.endPoint,
    port: config.port,
    useSSL: config.useSSL,
    accessKey: config.accessKey,
    secretKey: config.secretKey,
  });

  if (!cachedClient || cachedConfigSignature !== signature) {
    cachedClient = new Minio.Client({
      endPoint: config.endPoint,
      port: config.port,
      useSSL: config.useSSL,
      accessKey: config.accessKey,
      secretKey: config.secretKey,
    });
    cachedConfigSignature = signature;
    bucketInitPromises.clear();
  }

  return cachedClient;
}

export function setMinioClient(client) {
  customClientOverride = client || null;
  bucketInitPromises.clear();
}

export function resetMinioClient() {
  customClientOverride = null;
  cachedClient = null;
  cachedConfigSignature = "";
  bucketInitPromises.clear();
}

export function isSafeObjectKey(key) {
  if (typeof key !== "string" || !key) return false;
  if (
    key.startsWith("/") ||
    key.endsWith("/") ||
    key.includes("..") ||
    key.includes("\\") ||
    key.includes("\0")
  ) {
    return false;
  }

  const segments = key.split("/");
  return segments.every(
    (segment) => segment.length > 0 && segment !== "." && segment !== ".."
  );
}

export function resolveExtension(originalName = "", mimetype = "", localFilePath = "") {
  const baseOriginal = path.basename(String(originalName || "").trim());
  const originalExt = path.extname(baseOriginal).toLowerCase();
  if (/^\.[a-z0-9]{1,10}$/.test(originalExt)) {
    return originalExt;
  }

  const normalizedMime = normalizeMimeType(mimetype);
  if (normalizedMime && MIME_EXTENSION_MAP[normalizedMime]) {
    return MIME_EXTENSION_MAP[normalizedMime];
  }

  const subtypeMatch = normalizedMime.match(/^(?:image|video)\/([a-z0-9]+)$/);
  if (subtypeMatch) {
    return `.${subtypeMatch[1]}`;
  }

  if (localFilePath) {
    const localExt = path.extname(path.basename(String(localFilePath))).toLowerCase();
    if (/^\.[a-z0-9]{1,10}$/.test(localExt) && localExt !== ".tmp") {
      return localExt;
    }
  }

  return "";
}

export function resolveContentType(mimetype = "", keyOrFilename = "") {
  const normalizedMime = normalizeMimeType(mimetype);
  if (normalizedMime && normalizedMime !== "application/octet-stream") {
    return normalizedMime;
  }

  const ext = path.extname(String(keyOrFilename || "")).toLowerCase();
  return EXTENSION_MIME_MAP[ext] || "application/octet-stream";
}

function sanitizeFolder(folder = "") {
  return String(folder || "")
    .replace(/\\/g, "/")
    .split("/")
    .filter((seg) => seg && seg !== "." && seg !== "..")
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, "_"))
    .filter(Boolean)
    .join("/");
}

function sanitizeBaseName(originalName = "", ext = "") {
  const baseName = path.basename(String(originalName || ""), ext);
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return cleaned || "media";
}

export function buildObjectKey({
  originalName = "",
  mimetype = "",
  folder = "",
  localFilePath = "",
} = {}) {
  const ext = resolveExtension(originalName, mimetype, localFilePath);
  const rawOriginalExt = path.extname(path.basename(String(originalName || "").trim()));
  const safeBase = sanitizeBaseName(originalName, rawOriginalExt);
  const id = crypto.randomUUID();
  const fileName = `${id}-${safeBase}${ext}`;
  const cleanFolder = sanitizeFolder(folder);
  return cleanFolder ? `${cleanFolder}/${fileName}` : fileName;
}

export function getMediaPublicBaseUrl() {
  const rawBase = String(process.env.MEDIA_PUBLIC_BASE_URL || DEFAULT_MEDIA_BASE_URL)
    .trim()
    .replace(/\/+$/, "");
  return rawBase || DEFAULT_MEDIA_BASE_URL;
}

export function buildMediaUrl(key) {
  return `${getMediaPublicBaseUrl()}/${key}`;
}

export async function ensureBucket() {
  const client = getMinioClient();
  const bucket = getBucketName();
  const cacheKey = bucket;

  if (bucketInitPromises.has(cacheKey)) {
    return bucketInitPromises.get(cacheKey);
  }

  const initPromise = (async () => {
    const exists = await client.bucketExists(bucket);
    if (!exists) {
      try {
        await client.makeBucket(bucket);
      } catch (err) {
        if (
          err?.code !== "BucketAlreadyOwnedByYou" &&
          err?.code !== "BucketAlreadyExists"
        ) {
          throw err;
        }
      }
    }
    return bucket;
  })().catch((err) => {
    bucketInitPromises.delete(cacheKey);
    throw err;
  });

  bucketInitPromises.set(cacheKey, initPromise);
  return initPromise;
}

export async function uploadToMinio(
  localFilePath,
  { mimetype = "", originalName = "", folder = "" } = {}
) {
  if (!localFilePath) {
    return null;
  }

  try {
    await ensureBucket();
    const client = getMinioClient();
    const bucket = getBucketName();
    const key = buildObjectKey({
      originalName,
      mimetype,
      folder,
      localFilePath,
    });
    const contentType = resolveContentType(mimetype, key);

    await client.fPutObject(bucket, key, localFilePath, {
      "Content-Type": contentType,
    });

    return {
      key,
      url: buildMediaUrl(key),
    };
  } finally {
    if (localFilePath && fs.existsSync(localFilePath)) {
      try {
        fs.unlinkSync(localFilePath);
      } catch {
        // Ignore temp file cleanup errors
      }
    }
  }
}

export function extractMinioKey(mediaUrl) {
  if (typeof mediaUrl !== "string") return null;
  const trimmed = mediaUrl.trim();
  if (!trimmed) return null;

  const withoutQueryOrHash = trimmed.split(/[?#]/, 1)[0];
  if (!withoutQueryOrHash) return null;

  let extracted = null;
  const configuredBase = getMediaPublicBaseUrl();

  if (
    configuredBase &&
    configuredBase !== DEFAULT_MEDIA_BASE_URL &&
    withoutQueryOrHash.startsWith(`${configuredBase}/`)
  ) {
    extracted = withoutQueryOrHash.slice(configuredBase.length + 1);
  } else if (/^https?:\/\//i.test(withoutQueryOrHash)) {
    try {
      const parsed = new URL(withoutQueryOrHash);
      const match = parsed.pathname.match(/(?:^|\/)api\/v1\/media\/(.+)$/);
      if (match) {
        extracted = match[1];
      }
    } catch {
      return null;
    }
  } else {
    const match = withoutQueryOrHash.match(/^(?:\/)?api\/v1\/media\/(.+)$/);
    if (match) {
      extracted = match[1];
    }
  }

  if (!extracted) return null;

  let decoded;
  try {
    decoded = decodeURIComponent(extracted);
  } catch {
    return null;
  }

  const normalizedKey = decoded.replace(/^\/+/, "");
  return isSafeObjectKey(normalizedKey) ? normalizedKey : null;
}

export async function deleteFromMinio(mediaUrl) {
  const key = extractMinioKey(mediaUrl);
  if (!key) {
    return null;
  }

  try {
    const client = getMinioClient();
    const bucket = getBucketName();
    await client.removeObject(bucket, key);
    return true;
  } catch (error) {
    console.error("MinIO delete error:", error);
    return null;
  }
}

export async function getMediaStat(key) {
  if (!isSafeObjectKey(key)) {
    throw new Error("Invalid media key");
  }
  const client = getMinioClient();
  const bucket = getBucketName();
  return await client.statObject(bucket, key);
}

export async function getMediaStream(key, offset, length) {
  if (!isSafeObjectKey(key)) {
    throw new Error("Invalid media key");
  }
  const client = getMinioClient();
  const bucket = getBucketName();

  if (offset !== undefined || length !== undefined) {
    const start = Number(offset ?? 0);
    const chunkLength =
      length !== undefined && length !== null ? Number(length) : 0;
    return await client.getPartialObject(bucket, key, start, chunkLength);
  }

  return await client.getObject(bucket, key);
}
