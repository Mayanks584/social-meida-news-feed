import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";

import { Post } from "../src/model/post.model.js";
import { User } from "../src/model/user.model.js";
import {
  buildMediaUrl,
  ensureBucket,
  extractMinioKey,
  getBucketName,
  getMediaPublicBaseUrl,
  getMinioClient,
  resolveContentType,
  resolveExtension,
} from "../src/utils/minio.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, "../.env");

const DEFAULT_TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;
const MAX_RETRIES = 2;
const USER_AGENT =
  "NewsFeedMediaMigrator/1.0 (+https://github.com/newsfeed; media-migration)";

const KNOWN_MEDIA_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
  ".ogg",
  ".ogv",
  ".mkv",
  ".mpeg",
  ".mpg",
  ".avi",
  ".3gp",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".svg",
  ".bmp",
  ".tif",
  ".tiff",
  ".heic",
  ".heif",
  ".ico",
]);

const EXTRA_MIME_EXTENSIONS = {
  "image/x-icon": ".ico",
  "image/vnd.microsoft.icon": ".ico",
};

const BLOCKED_TEXT_MIME_PREFIXES = [
  "text/html",
  "application/json",
  "application/xhtml+xml",
  "text/plain",
];

// Hosts whose dual-stack AAAA DNS lookup stalls undici's 10s connect timeout
// are cached here so subsequent requests use IPv4 directly instead of timing out.
const ipv4PreferredHosts = new Set();

export function parseCliArgs(argv) {
  let dryRun = false;
  let help = false;
  let postsOnly = false;

  for (const arg of argv) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--posts-only") {
      postsOnly = true;
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  return { dryRun, help, postsOnly };
}

function printUsage() {
  console.log(`Usage: node scripts/migrate-media-to-minio.js [options]

Migrate external Post.media and User.avatarUrl assets into MinIO idempotently.

Options:
  --dry-run       Inspect DB & MinIO and log planned migrations without uploading or modifying MongoDB
  --posts-only    Migrate Post.media only (skip User.avatarUrl)
  -h, --help      Show this help message
`);
}

export function isAlreadyMinioUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  if (extractMinioKey(trimmed)) {
    return true;
  }

  const configuredBase = getMediaPublicBaseUrl();
  return (
    trimmed.startsWith("/api/v1/media/") ||
    trimmed.startsWith(`${configuredBase}/`)
  );
}

export function isExternalHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function computeUrlHash(sourceUrl) {
  return crypto
    .createHash("sha256")
    .update(sourceUrl.trim())
    .digest("hex")
    .slice(0, 16);
}

export function extractKnownUrlExtension(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const decodedPath = decodeURIComponent(parsed.pathname || "");
    const baseName = path.basename(decodedPath);
    const ext = path.extname(baseName).toLowerCase();
    return KNOWN_MEDIA_EXTENSIONS.has(ext) ? ext : "";
  } catch {
    return "";
  }
}

function normalizeMimeType(rawContentType) {
  if (typeof rawContentType !== "string") return "";
  return rawContentType.split(";")[0].trim().toLowerCase();
}

function sniffExtensionFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return "";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return ".jpg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return ".png";
  }
  if (buffer.subarray(0, 4).toString("ascii") === "GIF8") {
    return ".gif";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    return ".mp4";
  }
  const headText = buffer
    .subarray(0, Math.min(buffer.length, 256))
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  if (headText.startsWith("<svg") || (headText.startsWith("<?xml") && headText.includes("<svg"))) {
    return ".svg";
  }
  return "";
}

export function resolveMediaExtensionAndType({
  sourceUrl,
  finalUrl = sourceUrl,
  rawContentType = "",
  buffer = null,
}) {
  const normalizedMime = normalizeMimeType(rawContentType);
  const urlExt =
    extractKnownUrlExtension(finalUrl) || extractKnownUrlExtension(sourceUrl);

  let ext = "";

  if (
    normalizedMime &&
    (normalizedMime.startsWith("image/") || normalizedMime.startsWith("video/"))
  ) {
    const mimeExt =
      EXTRA_MIME_EXTENSIONS[normalizedMime] ||
      resolveExtension("", normalizedMime);

    if (urlExt && resolveContentType("", urlExt) === normalizedMime) {
      ext = urlExt;
    } else if (mimeExt) {
      ext = mimeExt;
    } else {
      ext = urlExt;
    }
  } else {
    ext =
      urlExt ||
      resolveExtension(
        urlExt ? `media${urlExt}` : "",
        normalizedMime
      );
  }

  if (!ext && buffer) {
    ext = sniffExtensionFromBuffer(buffer);
  }

  let contentType = resolveContentType(normalizedMime, `migrated${ext}`);
  if (ext === ".svg") {
    contentType = "image/svg+xml";
  }
  return { ext, contentType };
}

function isNotFoundMinioError(err) {
  const code = String(err?.code || "").toLowerCase();
  const status = err?.httpStatusCode || err?.statusCode || err?.statuscode;
  return (
    code === "nosuchkey" ||
    code === "notfound" ||
    code === "nosuchbucket" ||
    status === 404
  );
}

async function listObjectsMatchingPrefix(client, bucket, prefix) {
  const matches = [];
  const stream = client.listObjectsV2(bucket, prefix, true);
  for await (const obj of stream) {
    if (
      obj?.name &&
      (obj.name === prefix || obj.name.startsWith(`${prefix}.`))
    ) {
      matches.push(obj);
    }
  }
  return matches;
}

async function findExistingMigratedObject(client, bucket, keyPrefix, sourceUrl) {
  const urlExt = extractKnownUrlExtension(sourceUrl);
  if (urlExt) {
    const candidateKey = `${keyPrefix}${urlExt}`;
    try {
      const stat = await client.statObject(bucket, candidateKey);
      if (Number(stat?.size) > 0) {
        return { key: candidateKey, stat };
      }
    } catch (err) {
      if (!isNotFoundMinioError(err)) {
        throw err;
      }
    }
  }

  const matches = await listObjectsMatchingPrefix(client, bucket, keyPrefix);
  for (const match of matches) {
    try {
      const stat = await client.statObject(bucket, match.name);
      if (Number(stat?.size) > 0) {
        return { key: match.name, stat };
      }
    } catch (err) {
      if (!isNotFoundMinioError(err)) {
        throw err;
      }
    }
  }

  return null;
}

function isNetworkOrConnectTimeoutError(err) {
  const code = String(err?.cause?.code || err?.code || "");
  return (
    err?.name === "TimeoutError" ||
    err?.name === "AbortError" ||
    err?.message === "fetch failed" ||
    /timeout/i.test(String(err?.message || "")) ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "EAI_AGAIN" ||
    code === "ENETUNREACH"
  );
}

function fetchViaNodeHttpIpv4(
  targetUrl,
  { headers, timeoutMs = DEFAULT_TIMEOUT_MS, redirectsLeft = MAX_REDIRECTS }
) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch (err) {
      reject(err);
      return;
    }

    const transport = parsed.protocol === "http:" ? http : https;
    let settled = false;
    const deadlineTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        req.destroy(new Error(`IPv4 HTTP timeout after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadlineTimer);
      fn(val);
    };

    const req = transport.get(
      targetUrl,
      {
        family: 4,
        headers,
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location;
        if (
          [301, 302, 303, 307, 308].includes(status) &&
          location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(location, targetUrl).toString();
          clearTimeout(deadlineTimer);
          settled = true;
          fetchViaNodeHttpIpv4(nextUrl, {
            headers,
            timeoutMs,
            redirectsLeft: redirectsLeft - 1,
          }).then(resolve, reject);
          return;
        }

        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          finish(resolve, {
            status,
            ok: status >= 200 && status < 300,
            finalUrl: targetUrl,
            contentType: String(res.headers["content-type"] || ""),
            retryAfter: String(res.headers["retry-after"] || ""),
            buffer: Buffer.concat(chunks),
          });
        });
        res.on("error", (err) => finish(reject, err));
      }
    );

    req.on("error", (err) => finish(reject, err));
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryDelayMs(retryAfterHeader, attempt) {
  const numeric = Number.parseInt(retryAfterHeader, 10);
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.min(numeric * 1000, 10000);
  }
  return Math.min(1500 * (attempt + 1), 6000);
}

async function downloadExternalMedia(sourceUrl, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const headers = {
    "User-Agent": USER_AGENT,
    Accept: "image/*,video/*,*/*;q=0.8",
  };
  const parsed = new URL(sourceUrl);
  const hostname = parsed.hostname;

  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      let response;

      if (ipv4PreferredHosts.has(hostname)) {
        response = await fetchViaNodeHttpIpv4(sourceUrl, { headers, timeoutMs });
      } else {
        try {
          const res = await fetch(sourceUrl, {
            headers,
            redirect: "follow",
            signal: AbortSignal.timeout(timeoutMs),
          });
          const arrayBuf = await res.arrayBuffer();
          response = {
            status: res.status,
            ok: res.ok,
            finalUrl: res.url || sourceUrl,
            contentType: res.headers.get("content-type") || "",
            retryAfter: res.headers.get("retry-after") || "",
            buffer: Buffer.from(arrayBuf),
          };
        } catch (fetchErr) {
          if (isNetworkOrConnectTimeoutError(fetchErr)) {
            response = await fetchViaNodeHttpIpv4(sourceUrl, {
              headers,
              timeoutMs,
            });
            ipv4PreferredHosts.add(hostname);
          } else {
            throw fetchErr;
          }
        }
      }

      if ((response.status === 429 || response.status === 503) && attempt < MAX_RETRIES) {
        const delayMs = parseRetryDelayMs(response.retryAfter, attempt);
        await sleep(delayMs);
        continue;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      if (!response.buffer || response.buffer.length === 0) {
        throw new Error("Empty response body (0 bytes)");
      }

      const normalizedMime = normalizeMimeType(response.contentType);
      if (
        BLOCKED_TEXT_MIME_PREFIXES.some((prefix) =>
          normalizedMime.startsWith(prefix)
        )
      ) {
        throw new Error(`Unexpected non-media Content-Type: ${normalizedMime}`);
      }

      return response;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES && isNetworkOrConnectTimeoutError(err)) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("Download failed");
}

async function writeBackupSnapshot(posts, users) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(
    os.tmpdir(),
    `newsfeed-media-backup-${timestamp}.json`
  );

  const snapshot = {
    exportedAt: new Date().toISOString(),
    postsCount: posts.length,
    usersCount: users.length,
    posts: posts.map((post) => ({
      postId: String(post._id),
      media: Array.isArray(post.media) ? post.media : [],
    })),
    users: users.map((user) => ({
      userId: String(user._id),
      avatarUrl: typeof user.avatarUrl === "string" ? user.avatarUrl : "",
    })),
  };

  await fs.writeFile(backupPath, JSON.stringify(snapshot, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });

  return backupPath;
}

async function migrateSingleMediaUrl({
  sourceUrl,
  folder,
  dryRun,
  bucketExists,
  client,
  bucket,
  sessionCache,
  stats,
  contextLabel,
}) {
  const trimmedUrl = sourceUrl.trim();
  const cacheKey = `${folder}:${trimmedUrl}`;

  if (sessionCache.has(cacheKey)) {
    const cached = sessionCache.get(cacheKey);
    if (cached.failed) {
      throw new Error(cached.error);
    }
    stats.dedupedInSession += 1;
    if (dryRun) {
      console.log(
        `[dry-run] ${contextLabel}: would reuse session-cached ${cached.key} (${trimmedUrl})`
      );
    }
    return cached;
  }

  const hash16 = computeUrlHash(trimmedUrl);
  const keyPrefix = `${folder}/migrated-${hash16}`;

  if (bucketExists) {
    const existing = await findExistingMigratedObject(
      client,
      bucket,
      keyPrefix,
      trimmedUrl
    );
    if (existing) {
      const result = {
        key: existing.key,
        url: buildMediaUrl(existing.key),
        size: Number(existing.stat.size),
        reusedExisting: true,
      };
      sessionCache.set(cacheKey, result);
      stats.reusedExistingMinio += 1;
      if (dryRun) {
        console.log(
          `[dry-run] ${contextLabel}: already in MinIO as ${result.key} -> ${result.url}`
        );
      }
      return result;
    }
  }

  if (dryRun) {
    const guessedExt = extractKnownUrlExtension(trimmedUrl) || ".<ext-from-mime>";
    const plannedKey = `${keyPrefix}${guessedExt}`;
    const planned = {
      key: plannedKey,
      url: buildMediaUrl(plannedKey),
      reusedExisting: false,
      dryRun: true,
    };
    sessionCache.set(cacheKey, planned);
    stats.wouldUpload += 1;
    console.log(
      `[dry-run] ${contextLabel}: would download ${trimmedUrl} -> ${plannedKey}`
    );
    return planned;
  }

  // Polite throttle for Wikimedia to avoid 429 rate-limiting
  if (new URL(trimmedUrl).hostname.endsWith("wikimedia.org")) {
    await sleep(150);
  }

  let downloaded;
  try {
    downloaded = await downloadExternalMedia(trimmedUrl);
  } catch (err) {
    sessionCache.set(cacheKey, { failed: true, error: err.message });
    throw err;
  }

  const { ext, contentType } = resolveMediaExtensionAndType({
    sourceUrl: trimmedUrl,
    finalUrl: downloaded.finalUrl,
    rawContentType: downloaded.contentType,
    buffer: downloaded.buffer,
  });

  const key = `${keyPrefix}${ext}`;
  await client.putObject(bucket, key, downloaded.buffer, downloaded.buffer.length, {
    "Content-Type": contentType,
  });

  const stat = await client.statObject(bucket, key);
  const verifiedSize = Number(stat?.size || 0);
  if (verifiedSize <= 0) {
    throw new Error(`statObject returned invalid size (${verifiedSize}) for ${key}`);
  }

  const result = {
    key,
    url: buildMediaUrl(key),
    size: verifiedSize,
    contentType,
    reusedExisting: false,
  };
  sessionCache.set(cacheKey, result);
  stats.uploaded += 1;
  console.log(
    `[uploaded] ${contextLabel}: ${trimmedUrl} -> ${key} (${contentType}, ${verifiedSize} bytes)`
  );
  return result;
}

export async function runMigration({
  dryRun = false,
  postsOnly = false,
  reuseConnection = false,
} = {}) {
  const shouldReuseConnection =
    Boolean(reuseConnection) || mongoose.connection.readyState === 1;

  if (!reuseConnection && fsSync.existsSync(ENV_PATH)) {
    dotenv.config({ path: ENV_PATH });
  }

  if (!shouldReuseConnection && !process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set in backend/.env");
  }

  const client = getMinioClient();
  const bucket = getBucketName();

  if (!shouldReuseConnection) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  try {
    let bucketExists = await client.bucketExists(bucket);
    if (!dryRun && !bucketExists) {
      await ensureBucket();
      bucketExists = true;
    }

    const posts = await Post.find({}, { media: 1 }).sort({ _id: 1 }).lean();
    const users = await User.find({}, { avatarUrl: 1, username: 1 })
      .sort({ _id: 1 })
      .lean();

    let backupPath = null;
    if (!dryRun) {
      backupPath = await writeBackupSnapshot(posts, users);
      console.log(`Backup snapshot written to: ${backupPath}`);
    } else {
      console.log("[dry-run] Skipping backup snapshot, MinIO uploads, and MongoDB writes.");
    }

    const sessionCache = new Map();
    const failures = [];
    const stats = {
      postsScanned: posts.length,
      postsWithMedia: 0,
      postsUpdated: 0,
      postMediaTotal: 0,
      postMediaSkippedMinio: 0,
      postMediaSkippedOther: 0,
      usersScanned: postsOnly ? 0 : users.length,
      usersWithAvatar: 0,
      usersUpdated: 0,
      avatarsSkippedMinio: 0,
      avatarsSkippedEmpty: 0,
      avatarsSkippedOther: 0,
      uploaded: 0,
      wouldUpload: 0,
      reusedExistingMinio: 0,
      dedupedInSession: 0,
      failedCount: 0,
    };

    for (const post of posts) {
      const mediaList = Array.isArray(post.media) ? post.media : [];
      if (mediaList.length === 0) continue;

      stats.postsWithMedia += 1;
      const updatedMedia = [...mediaList];
      let postChanged = false;

      for (let i = 0; i < mediaList.length; i += 1) {
        const rawUrl = mediaList[i];
        stats.postMediaTotal += 1;

        if (isAlreadyMinioUrl(rawUrl)) {
          stats.postMediaSkippedMinio += 1;
          continue;
        }

        if (!isExternalHttpUrl(rawUrl)) {
          stats.postMediaSkippedOther += 1;
          continue;
        }

        try {
          const migrated = await migrateSingleMediaUrl({
            sourceUrl: rawUrl,
            folder: "posts",
            dryRun,
            bucketExists,
            client,
            bucket,
            sessionCache,
            stats,
            contextLabel: `Post ${post._id}[${i}]`,
          });

          if (migrated.url !== rawUrl) {
            updatedMedia[i] = migrated.url;
            postChanged = true;
          }
        } catch (err) {
          stats.failedCount += 1;
          failures.push({
            model: "Post",
            id: String(post._id),
            index: i,
            url: rawUrl,
            reason: err.message,
          });
          console.warn(
            `[WARN] Post ${post._id} media[${i}] failed (${rawUrl}): ${err.message} — preserving original URL`
          );
        }
      }

      if (postChanged) {
        stats.postsUpdated += 1;
        if (!dryRun) {
          await Post.updateOne(
            { _id: post._id },
            { $set: { media: updatedMedia } }
          );
        }
      }
    }

    if (!postsOnly) {
      for (const user of users) {
        const rawUrl = typeof user.avatarUrl === "string" ? user.avatarUrl : "";
        if (!rawUrl.trim()) {
          stats.avatarsSkippedEmpty += 1;
          continue;
        }

        stats.usersWithAvatar += 1;

        if (isAlreadyMinioUrl(rawUrl)) {
          stats.avatarsSkippedMinio += 1;
          continue;
        }

        if (!isExternalHttpUrl(rawUrl)) {
          stats.avatarsSkippedOther += 1;
          continue;
        }

        try {
          const migrated = await migrateSingleMediaUrl({
            sourceUrl: rawUrl,
            folder: "avatars",
            dryRun,
            bucketExists,
            client,
            bucket,
            sessionCache,
            stats,
            contextLabel: `User @${user.username || user._id}`,
          });

          if (migrated.url !== rawUrl) {
            stats.usersUpdated += 1;
            if (!dryRun) {
              await User.updateOne(
                { _id: user._id },
                { $set: { avatarUrl: migrated.url } }
              );
            }
          }
        } catch (err) {
          stats.failedCount += 1;
          failures.push({
            model: "User",
            id: String(user._id),
            username: user.username || "",
            url: rawUrl,
            reason: err.message,
          });
          console.warn(
            `[WARN] User ${user._id} (@${user.username}) avatarUrl failed (${rawUrl}): ${err.message} — preserving original URL`
          );
        }
      }
    }

    console.log("\n=== Migration Summary ===");
    console.log(
      JSON.stringify(
        {
          dryRun,
          postsOnly,
          bucket,
          backupPath,
          stats,
          failures,
        },
        null,
        2
      )
    );

    return { dryRun, postsOnly, bucket, backupPath, stats, failures };
  } finally {
    if (!shouldReuseConnection) {
      await mongoose.disconnect();
    }
  }
}

async function main() {
  let options;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n`);
    printUsage();
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    printUsage();
    return;
  }

  await runMigration(options);
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  main().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}
