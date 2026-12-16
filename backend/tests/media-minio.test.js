import test, { before, after, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import multer from "multer";

import { app } from "../src/app.js";
import { User } from "../src/model/user.model.js";
import { Post } from "../src/model/post.model.js";
import {
  MAX_MEDIA_FILE_SIZE,
  TEMP_UPLOAD_DIR,
  mediaFileFilter,
  upload,
} from "../src/middleware/multer.js";
import { parseRangeHeader } from "../src/routes/media.route.js";
import {
  buildObjectKey,
  deleteFromMinio,
  ensureBucket,
  extractMinioKey,
  getMinioConfig,
  resetMinioClient,
  resolveContentType,
  resolveExtension,
  setMinioClient,
  uploadToMinio,
} from "../src/utils/minio.js";
import { runMigration } from "../scripts/migrate-media-to-minio.js";
import { createInMemoryStore } from "./helpers/mockDb.js";

process.env.ACCESS_TOKEN_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "test-access-secret";

function createMockMinioStorage(initialObjects = {}) {
  const buckets = new Set();
  const objects = new Map();
  const calls = {
    bucketExists: 0,
    makeBucket: 0,
    fPutObject: [],
    statObject: [],
    getObject: [],
    getPartialObject: [],
    removeObject: [],
  };

  for (const [key, entry] of Object.entries(initialObjects)) {
    objects.set(key, {
      data: Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data),
      contentType: entry.contentType || "application/octet-stream",
      etag: entry.etag || "mock-etag-123",
    });
  }

  const client = {
    async bucketExists(bucket) {
      calls.bucketExists += 1;
      return buckets.has(bucket);
    },
    async makeBucket(bucket) {
      calls.makeBucket += 1;
      buckets.add(bucket);
    },
    async fPutObject(bucket, key, filePath, metaData = {}) {
      const data = fs.readFileSync(filePath);
      calls.fPutObject.push({ bucket, key, filePath, metaData, size: data.length });
      objects.set(key, {
        data,
        contentType:
          metaData["Content-Type"] ||
          metaData["content-type"] ||
          "application/octet-stream",
        etag: `etag-${objects.size + 1}`,
      });
      return { etag: `etag-${objects.size}` };
    },
    async statObject(bucket, key) {
      calls.statObject.push({ bucket, key });
      const obj = objects.get(key);
      if (!obj) {
        const err = new Error("The specified key does not exist.");
        err.code = "NoSuchKey";
        err.httpStatusCode = 404;
        throw err;
      }
      return {
        size: obj.data.length,
        etag: obj.etag,
        lastModified: new Date(),
        metaData: {
          "content-type": obj.contentType,
        },
      };
    },
    async getObject(bucket, key) {
      calls.getObject.push({ bucket, key });
      const obj = objects.get(key);
      if (!obj) {
        const err = new Error("Not Found");
        err.code = "NoSuchKey";
        err.httpStatusCode = 404;
        throw err;
      }
      return Readable.from(obj.data);
    },
    async getPartialObject(bucket, key, offset, length = 0) {
      calls.getPartialObject.push({ bucket, key, offset, length });
      const obj = objects.get(key);
      if (!obj) {
        const err = new Error("Not Found");
        err.code = "NoSuchKey";
        err.httpStatusCode = 404;
        throw err;
      }
      const end = length > 0 ? offset + length : obj.data.length;
      return Readable.from(obj.data.subarray(offset, end));
    },
    async removeObject(bucket, key) {
      calls.removeObject.push({ bucket, key });
      objects.delete(key);
    },
  };

  return { client, buckets, objects, calls };
}

function signToken(user) {
  return jwt.sign(
    { _id: user._id.toString(), username: user.username, email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "1h" }
  );
}

let server;
let baseUrl;
let db;
let alice;
let aliceToken;
let tempDir;
const envBackup = {};
const ENV_KEYS = [
  "MINIO_ENDPOINT",
  "MINIO_PORT",
  "MINIO_USE_SSL",
  "MINIO_ACCESS_KEY",
  "MINIO_SECRET_KEY",
  "MINIO_ROOT_USER",
  "MINIO_ROOT_PASSWORD",
  "MINIO_BUCKET",
  "MEDIA_PUBLIC_BASE_URL",
];

before(async () => {
  for (const key of ENV_KEYS) {
    envBackup[key] = process.env[key];
  }
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "newsfeed-minio-test-"));
  db = createInMemoryStore();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  resetMinioClient();
  db.restore();
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

beforeEach(async () => {
  resetMinioClient();
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
  db.clear();
  alice = await User.create({
    username: "alice",
    email: "alice@example.com",
    name: "Alice",
  });
  aliceToken = signToken(alice);
});

afterEach(() => {
  resetMinioClient();
  for (const key of ENV_KEYS) {
    if (envBackup[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = envBackup[key];
    }
  }
});

test("getMinioConfig applies defaults and reads MINIO_* / ROOT_* env vars lazily", () => {
  assert.deepEqual(getMinioConfig(), {
    endPoint: "127.0.0.1",
    port: 9000,
    useSSL: false,
    accessKey: "",
    secretKey: "",
    bucket: "newsfeed-media",
  });

  process.env.MINIO_ENDPOINT = "https://minio.internal/";
  process.env.MINIO_PORT = "9443";
  process.env.MINIO_USE_SSL = "true";
  process.env.MINIO_ROOT_USER = "root-user";
  process.env.MINIO_ROOT_PASSWORD = "root-password";
  process.env.MINIO_BUCKET = "custom-media";

  assert.deepEqual(getMinioConfig(), {
    endPoint: "minio.internal",
    port: 9443,
    useSSL: true,
    accessKey: "root-user",
    secretKey: "root-password",
    bucket: "custom-media",
  });
});

test("resolveExtension, resolveContentType, and buildObjectKey preserve and infer media extensions", () => {
  const cases = [
    ["clip.MP4", "video/mp4", ".mp4", "video/mp4"],
    ["movie.mov", "video/quicktime", ".mov", "video/quicktime"],
    ["stream.webm", "video/webm", ".webm", "video/webm"],
    ["trailer.m4v", "video/x-m4v", ".m4v", "video/x-m4v"],
    ["audio.ogg", "video/ogg", ".ogg", "video/ogg"],
    ["photo.jpg", "image/jpeg", ".jpg", "image/jpeg"],
    ["avatar.png", "image/png", ".png", "image/png"],
    ["banner.webp", "image/webp", ".webp", "image/webp"],
    ["blob", "video/mp4", ".mp4", "video/mp4"],
    ["upload", "video/quicktime", ".mov", "video/quicktime"],
    ["capture", "video/webm", ".webm", "video/webm"],
    ["unknown", "image/webp", ".webp", "image/webp"],
  ];

  for (const [originalName, mimetype, expectedExt, expectedMime] of cases) {
    assert.equal(resolveExtension(originalName, mimetype), expectedExt);
    const key = buildObjectKey({ originalName, mimetype, folder: "posts" });
    assert.ok(key.startsWith("posts/"), `Expected folder prefix for ${key}`);
    assert.ok(key.endsWith(expectedExt), `Expected ${key} to end with ${expectedExt}`);
    assert.equal(resolveContentType("", key), expectedMime);
  }

  const traversalKey = buildObjectKey({
    originalName: "../../evil..video (1).mp4",
    mimetype: "video/mp4",
    folder: "../posts/",
  });
  assert.match(traversalKey, /^posts\/[0-9a-f-]+-evil_video_1\.mp4$/);
  assert.equal(traversalKey.includes(".."), false);
});

test("ensureBucket is idempotent under concurrency and recovers after transient error", async () => {
  let attempt = 0;
  const storage = createMockMinioStorage();
  const flakyClient = {
    ...storage.client,
    async bucketExists(bucket) {
      attempt += 1;
      if (attempt === 1) {
        throw new Error("MinIO booting");
      }
      return storage.client.bucketExists(bucket);
    },
  };
  setMinioClient(flakyClient);

  await assert.rejects(() => ensureBucket(), /MinIO booting/);

  const [b1, b2, b3] = await Promise.all([
    ensureBucket(),
    ensureBucket(),
    ensureBucket(),
  ]);
  assert.equal(b1, "newsfeed-media");
  assert.equal(b2, "newsfeed-media");
  assert.equal(b3, "newsfeed-media");
  assert.equal(storage.calls.makeBucket, 1);
  assert.equal(attempt, 2);
});

test("uploadToMinio streams from disk, sets Content-Type, cleans temp file on success & failure", async () => {
  const storage = createMockMinioStorage();
  setMinioClient(storage.client);

  const filePath = path.join(tempDir, "sample-video.mp4");
  fs.writeFileSync(filePath, Buffer.from("fake-mp4-video-bytes"));

  const result = await uploadToMinio(filePath, {
    mimetype: "video/mp4",
    originalName: "vacation clip.mp4",
    folder: "posts",
  });

  assert.ok(result.key.startsWith("posts/"));
  assert.ok(result.key.endsWith(".mp4"));
  assert.equal(result.url, `/api/v1/media/${result.key}`);
  assert.equal(fs.existsSync(filePath), false, "Temp file should be deleted");
  assert.equal(storage.calls.fPutObject.length, 1);
  assert.equal(storage.calls.fPutObject[0].metaData["Content-Type"], "video/mp4");

  // Failure path still deletes temp file
  const failPath = path.join(tempDir, "fail.webm");
  fs.writeFileSync(failPath, Buffer.from("fail-bytes"));
  setMinioClient({
    ...storage.client,
    async fPutObject() {
      throw new Error("Disk full");
    },
  });

  await assert.rejects(
    () =>
      uploadToMinio(failPath, {
        mimetype: "video/webm",
        originalName: "fail.webm",
        folder: "posts",
      }),
    /Disk full/
  );
  assert.equal(fs.existsSync(failPath), false, "Temp file deleted on failure");
});

test("extractMinioKey and deleteFromMinio handle relative, full, custom-base, external, and traversal URLs", async () => {
  assert.equal(
    extractMinioKey("/api/v1/media/posts/123-clip.mp4"),
    "posts/123-clip.mp4"
  );
  assert.equal(
    extractMinioKey("/api/v1/media/posts/123-clip.mp4?download=1#t=4"),
    "posts/123-clip.mp4"
  );
  assert.equal(
    extractMinioKey("https://api.newsfeed.app/api/v1/media/avatars/abc-face.webp"),
    "avatars/abc-face.webp"
  );
  assert.equal(
    extractMinioKey("http://localhost:8000/api/v1/media/posts/demo.mov"),
    "posts/demo.mov"
  );

  process.env.MEDIA_PUBLIC_BASE_URL = "https://cdn.newsfeed.app/media-assets/";
  assert.equal(
    extractMinioKey("https://cdn.newsfeed.app/media-assets/posts/xyz.mp4"),
    "posts/xyz.mp4"
  );
  delete process.env.MEDIA_PUBLIC_BASE_URL;

  for (const nonMinio of [
    "",
    null,
    undefined,
    "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg",
    "https://example.com/avatar.png",
    "/api/v1/media/",
    "/api/v1/media/../secret.txt",
    "/api/v1/media/posts/%2e%2e/secret.txt",
    "https://example.com/api/v1/media/posts/../../secret",
  ]) {
    assert.equal(extractMinioKey(nonMinio), null, `Expected null for ${nonMinio}`);
  }

  const storage = createMockMinioStorage({
    "posts/keep-me.mp4": { data: "abc", contentType: "video/mp4" },
  });
  setMinioClient(storage.client);

  // Non-MinIO URL should be a no-op
  const noopRes = await deleteFromMinio(
    "https://res.cloudinary.com/demo/video/upload/v1/old.mp4"
  );
  assert.equal(noopRes, null);
  assert.equal(storage.calls.removeObject.length, 0);

  // Valid MinIO URL deletes object
  const deleted = await deleteFromMinio("/api/v1/media/posts/keep-me.mp4");
  assert.equal(deleted, true);
  assert.deepEqual(storage.calls.removeObject, [
    { bucket: "newsfeed-media", key: "posts/keep-me.mp4" },
  ]);
  assert.equal(storage.objects.has("posts/keep-me.mp4"), false);
});

test("parseRangeHeader parses closed, open-ended, suffix, clamped, and invalid byte ranges", () => {
  assert.deepEqual(parseRangeHeader(undefined, 1000), { isRange: false });
  assert.deepEqual(parseRangeHeader("items=0-5", 1000), { isRange: false });

  assert.deepEqual(parseRangeHeader("bytes=0-99", 1000), {
    isRange: true,
    invalid: false,
    start: 0,
    end: 99,
    length: 100,
  });
  assert.deepEqual(parseRangeHeader("bytes=500-", 1000), {
    isRange: true,
    invalid: false,
    start: 500,
    end: 999,
    length: 500,
  });
  assert.deepEqual(parseRangeHeader("bytes=900-5000", 1000), {
    isRange: true,
    invalid: false,
    start: 900,
    end: 999,
    length: 100,
  });
  assert.deepEqual(parseRangeHeader("bytes=-250", 1000), {
    isRange: true,
    invalid: false,
    start: 750,
    end: 999,
    length: 250,
  });
  assert.deepEqual(parseRangeHeader("bytes=-2000", 1000), {
    isRange: true,
    invalid: false,
    start: 0,
    end: 999,
    length: 1000,
  });

  for (const bad of [
    "bytes=1000-1005",
    "bytes=500-200",
    "bytes=-0",
    "bytes=-",
    "bytes=abc-def",
    "bytes=0-1, 4-5",
  ]) {
    assert.deepEqual(parseRangeHeader(bad, 1000), {
      isRange: true,
      invalid: true,
    });
  }

  assert.deepEqual(parseRangeHeader("bytes=0-0", 0), {
    isRange: true,
    invalid: true,
  });
});

test("Express 5 /api/v1/media/* route serves full 200, partial 206 Range streams, 416, 404, and rejects traversal", async () => {
  const videoPayload = Buffer.from("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"); // 36 bytes
  const storage = createMockMinioStorage({
    "posts/sample-clip.mp4": {
      data: videoPayload,
      contentType: "video/mp4",
      etag: "abc123etag",
    },
  });
  setMinioClient(storage.client);

  // Full 200 stream
  const fullRes = await fetch(`${baseUrl}/api/v1/media/posts/sample-clip.mp4`);
  assert.equal(fullRes.status, 200);
  assert.equal(fullRes.headers.get("content-type"), "video/mp4");
  assert.equal(fullRes.headers.get("accept-ranges"), "bytes");
  assert.equal(fullRes.headers.get("etag"), '"abc123etag"');
  assert.equal(
    fullRes.headers.get("cache-control"),
    "public, max-age=31536000, immutable"
  );
  assert.equal(fullRes.headers.get("content-length"), String(videoPayload.length));
  assert.deepEqual(Buffer.from(await fullRes.arrayBuffer()), videoPayload);

  // 206 Partial Content closed range
  const rangeRes = await fetch(`${baseUrl}/api/v1/media/posts/sample-clip.mp4`, {
    headers: { Range: "bytes=10-19" },
  });
  assert.equal(rangeRes.status, 206);
  assert.equal(rangeRes.headers.get("content-range"), "bytes 10-19/36");
  assert.equal(rangeRes.headers.get("content-length"), "10");
  assert.equal(await rangeRes.text(), "ABCDEFGHIJ");

  // 206 Partial Content open-ended seeking range
  const openRes = await fetch(`${baseUrl}/api/v1/media/posts/sample-clip.mp4`, {
    headers: { Range: "bytes=30-" },
  });
  assert.equal(openRes.status, 206);
  assert.equal(openRes.headers.get("content-range"), "bytes 30-35/36");
  assert.equal(openRes.headers.get("content-length"), "6");
  assert.equal(await openRes.text(), "UVWXYZ");

  // 416 Unsatisfiable range
  const badRangeRes = await fetch(`${baseUrl}/api/v1/media/posts/sample-clip.mp4`, {
    headers: { Range: "bytes=100-200" },
  });
  assert.equal(badRangeRes.status, 416);
  assert.equal(badRangeRes.headers.get("content-range"), "bytes */36");

  // HEAD request returns headers without opening object stream
  const headCallsBefore = storage.calls.getObject.length + storage.calls.getPartialObject.length;
  const headRes = await fetch(`${baseUrl}/api/v1/media/posts/sample-clip.mp4`, {
    method: "HEAD",
  });
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get("content-length"), "36");
  assert.equal(
    storage.calls.getObject.length + storage.calls.getPartialObject.length,
    headCallsBefore
  );

  // 404 Not Found
  const missingRes = await fetch(`${baseUrl}/api/v1/media/posts/does-not-exist.mp4`);
  assert.equal(missingRes.status, 404);
  const missingBody = await missingRes.json();
  assert.equal(missingBody.success, false);

  // Path traversal rejected with 400 across raw HTTP dot segments and encoded slashes
  for (const traversalPath of [
    "/api/v1/media/posts/../secret.txt",
    "/api/v1/media/posts/%2e%2e/secret.txt",
    "/api/v1/media/posts/%2e%2e%2fsecret.txt",
    "/api/v1/media/..%5Csecret.txt",
  ]) {
    const status = await new Promise((resolve, reject) => {
      const req = http.get(
        {
          host: "127.0.0.1",
          port: server.address().port,
          path: traversalPath,
        },
        (res) => {
          res.resume();
          resolve(res.statusCode);
        }
      );
      req.on("error", reject);
    });
    assert.equal(status, 400, `Expected 400 for ${traversalPath}`);
  }

  const emptySlashRes = await fetch(`${baseUrl}/api/v1/media/`);
  assert.equal(emptySlashRes.status, 400);

  const emptyNoSlashRes = await fetch(`${baseUrl}/api/v1/media`);
  assert.equal(emptyNoSlashRes.status, 400);
});

test("Multer enforces image/* & video/* fileFilter, 100MB limit, and app error handler returns 413 / 400", async () => {
  assert.equal(MAX_MEDIA_FILE_SIZE, 100 * 1024 * 1024);
  assert.equal(upload.limits.fileSize, 100 * 1024 * 1024);

  // Direct fileFilter checks
  await new Promise((resolve) => {
    mediaFileFilter({}, { mimetype: "video/mp4" }, (err, accepted) => {
      assert.equal(err, null);
      assert.equal(accepted, true);
      resolve();
    });
  });

  await new Promise((resolve) => {
    mediaFileFilter({}, { mimetype: "image/webp" }, (err, accepted) => {
      assert.equal(err, null);
      assert.equal(accepted, true);
      resolve();
    });
  });

  await new Promise((resolve) => {
    mediaFileFilter({}, { mimetype: "application/pdf" }, (err) => {
      assert.ok(err);
      assert.equal(err.statuscode, 400);
      resolve();
    });
  });

  // Integration check through /api/v1/posts rejecting unsupported file type
  const form = new FormData();
  form.append(
    "media",
    new Blob(["plain text"], { type: "text/plain" }),
    "notes.txt"
  );
  const badUploadRes = await fetch(`${baseUrl}/api/v1/posts`, {
    method: "POST",
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: form,
  });
  assert.equal(badUploadRes.status, 400);
  const badUploadJson = await badUploadRes.json();
  assert.equal(badUploadJson.success, false);
  assert.match(badUploadJson.message, /Only image and video files are allowed/i);

  // Verify app global error handler maps MulterError LIMIT_FILE_SIZE -> 413 and other MulterError -> 400
  const testApp = express();
  const tinyMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 16 },
  });
  testApp.post("/tiny-upload", tinyMulter.single("file"), (_req, res) =>
    res.json({ ok: true })
  );
  testApp.post("/unexpected-field", tinyMulter.single("file"), (_req, res) =>
    res.json({ ok: true })
  );
  // Reuse the global error handler mounted on `app`
  const appErrorLayer = app.router.stack.at(-1);
  testApp.use(appErrorLayer.handle);

  const tinyServer = http.createServer(testApp);
  await new Promise((resolve) => tinyServer.listen(0, "127.0.0.1", resolve));
  try {
    const tinyBase = `http://127.0.0.1:${tinyServer.address().port}`;
    const bigForm = new FormData();
    bigForm.append(
      "file",
      new Blob([Buffer.alloc(64, 1)], { type: "video/mp4" }),
      "too-big.mp4"
    );
    const tooLargeRes = await fetch(`${tinyBase}/tiny-upload`, {
      method: "POST",
      body: bigForm,
    });
    assert.equal(tooLargeRes.status, 413);
    const tooLargeJson = await tooLargeRes.json();
    assert.equal(tooLargeJson.statusCode, 413);
    assert.equal(tooLargeJson.success, false);

    const wrongFieldForm = new FormData();
    wrongFieldForm.append(
      "wrong",
      new Blob(["ok"], { type: "image/png" }),
      "pic.png"
    );
    const wrongFieldRes = await fetch(`${tinyBase}/unexpected-field`, {
      method: "POST",
      body: wrongFieldForm,
    });
    assert.equal(wrongFieldRes.status, 400);
    const wrongFieldJson = await wrongFieldRes.json();
    assert.equal(wrongFieldJson.statusCode, 400);
    assert.equal(wrongFieldJson.success, false);
  } finally {
    await new Promise((resolve) => tinyServer.close(resolve));
  }
});

test("Post and User profile controllers upload to MinIO, enforce max 4 media items, and clean up deleted objects", async () => {
  const storage = createMockMinioStorage();
  setMinioClient(storage.client);

  // Create post with video upload
  const postForm = new FormData();
  postForm.append("content", "Check out this video!");
  postForm.append(
    "media",
    new Blob([Buffer.from("mock-video-stream")], { type: "video/quicktime" }),
    "demo.mov"
  );
  const createRes = await fetch(`${baseUrl}/api/v1/posts`, {
    method: "POST",
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: postForm,
  });
  assert.equal(createRes.status, 201);
  const createJson = await createRes.json();
  assert.equal(createJson.data.media.length, 1);
  const videoUrl = createJson.data.media[0];
  assert.match(videoUrl, /^\/api\/v1\/media\/posts\/.+\.mov$/);

  // Stream uploaded video back via /api/v1/media/*
  const playbackRes = await fetch(`${baseUrl}${videoUrl}`, {
    headers: { Range: "bytes=0-3" },
  });
  assert.equal(playbackRes.status, 206);
  assert.equal(playbackRes.headers.get("content-type"), "video/quicktime");
  assert.equal(await playbackRes.text(), "mock");

  // Enforce max 4 media files on post creation and verify temp files are cleaned
  const tempBefore = fs.readdirSync(TEMP_UPLOAD_DIR).length;
  const tooManyForm = new FormData();
  for (let i = 0; i < 5; i += 1) {
    tooManyForm.append(
      "media",
      new Blob([`img-${i}`], { type: "image/png" }),
      `img-${i}.png`
    );
  }
  const tooManyRes = await fetch(`${baseUrl}/api/v1/posts`, {
    method: "POST",
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: tooManyForm,
  });
  assert.equal(tooManyRes.status, 400);
  const tooManyJson = await tooManyRes.json();
  assert.match(tooManyJson.message, /at most 4 media items/i);
  assert.equal(fs.readdirSync(TEMP_UPLOAD_DIR).length, tempBefore);

  // Add legacy Cloudinary URL to post and delete post -> removes MinIO object cleanly
  const createdPost = await Post.findById(createJson.data._id);
  createdPost.media.push(
    "https://res.cloudinary.com/demo/image/upload/v123/legacy.jpg"
  );
  await createdPost.save();

  const deleteRes = await fetch(`${baseUrl}/api/v1/posts/${createdPost._id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${aliceToken}` },
  });
  assert.equal(deleteRes.status, 200);
  assert.equal(storage.objects.size, 0);

  // Profile avatar upload stores under avatars/ and replaces previous MinIO avatar
  const avatarForm1 = new FormData();
  avatarForm1.append(
    "avatar",
    new Blob(["avatar-1"], { type: "image/png" }),
    "avatar1.png"
  );
  const profRes1 = await fetch(`${baseUrl}/api/v1/users/profile`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: avatarForm1,
  });
  assert.equal(profRes1.status, 200);
  const profJson1 = await profRes1.json();
  const firstAvatarUrl = profJson1.data.user.avatarUrl;
  assert.match(firstAvatarUrl, /^\/api\/v1\/media\/avatars\/.+\.png$/);

  const avatarForm2 = new FormData();
  avatarForm2.append(
    "avatar",
    new Blob(["avatar-2"], { type: "image/webp" }),
    "avatar2.webp"
  );
  const profRes2 = await fetch(`${baseUrl}/api/v1/users/profile`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${aliceToken}` },
    body: avatarForm2,
  });
  assert.equal(profRes2.status, 200);
  const profJson2 = await profRes2.json();
  const secondAvatarUrl = profJson2.data.user.avatarUrl;
  assert.match(secondAvatarUrl, /^\/api\/v1\/media\/avatars\/.+\.webp$/);
  assert.equal(storage.objects.has(extractMinioKey(firstAvatarUrl)), false);
  assert.equal(storage.objects.has(extractMinioKey(secondAvatarUrl)), true);
});

test("runMigration supports reuseConnection without disconnecting and keeps CLI connect/disconnect lifecycle", async () => {
  const storage = createMockMinioStorage();
  storage.client.putObject = async (_bucket, key, buffer, _size, metaData = {}) => {
    const data = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    storage.objects.set(key, {
      data,
      contentType: metaData["Content-Type"] || "application/octet-stream",
      etag: `etag-${storage.objects.size + 1}`,
    });
    return { etag: `etag-${storage.objects.size}` };
  };
  storage.client.listObjectsV2 = (_bucket, prefix) =>
    (async function* () {
      for (const [key, obj] of storage.objects.entries()) {
        if (key.startsWith(prefix)) {
          yield { name: key, size: obj.data.length };
        }
      }
    })();
  setMinioClient(storage.client);

  alice.avatarUrl = "https://res.cloudinary.com/demo/image/upload/v1/avatar.png";
  await alice.save();

  const legacyPost = await Post.create({
    authorId: alice._id,
    content: "Legacy cloudinary post",
    media: [
      "https://res.cloudinary.com/demo/image/upload/v1/photo.jpg",
      "/api/v1/media/posts/already-migrated.png",
    ],
  });

  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  const originalReadyState = mongoose.connection.readyState;
  const backupPaths = [];

  const postUpdateMock = mock.method(Post, "updateOne", async (filter, update) => {
    const doc = db.collections
      .get(Post)
      .find((item) => String(item._id) === String(filter._id));
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
    Object.assign(doc, update.$set || {});
    return { matchedCount: 1, modifiedCount: 1 };
  });
  const userUpdateMock = mock.method(User, "updateOne", async (filter, update) => {
    const doc = db.collections
      .get(User)
      .find((item) => String(item._id) === String(filter._id));
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
    Object.assign(doc, update.$set || {});
    return { matchedCount: 1, modifiedCount: 1 };
  });
  const connectMock = mock.method(mongoose, "connect", async () => mongoose.connection);
  const disconnectMock = mock.method(mongoose, "disconnect", async () => {});

  globalThis.fetch = async (url) => {
    if (String(url).includes("avatar.png")) {
      return new Response(Buffer.from("fake-png-bytes"), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }
    if (String(url).includes("photo.jpg")) {
      return new Response(Buffer.from("fake-jpg-bytes"), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }
    return originalFetch(url);
  };

  try {
    // 1) reuseConnection: true runs without MONGODB_URI, connect, or disconnect
    delete process.env.MONGODB_URI;
    mongoose.connection.readyState = 0;

    const firstRun = await runMigration({ reuseConnection: true });
    if (firstRun.backupPath) backupPaths.push(firstRun.backupPath);

    assert.equal(connectMock.mock.callCount(), 0);
    assert.equal(disconnectMock.mock.callCount(), 0);
    assert.equal(firstRun.stats.uploaded, 2);
    assert.equal(firstRun.stats.postsUpdated, 1);
    assert.equal(firstRun.stats.usersUpdated, 1);
    assert.equal(firstRun.stats.postMediaSkippedMinio, 1);

    const updatedPost = await Post.findById(legacyPost._id).lean();
    const updatedAlice = await User.findById(alice._id).lean();
    assert.match(updatedPost.media[0], /^\/api\/v1\/media\/posts\/migrated-.*\.jpg$/);
    assert.equal(updatedPost.media[1], "/api/v1/media/posts/already-migrated.png");
    assert.match(updatedAlice.avatarUrl, /^\/api\/v1\/media\/avatars\/migrated-.*\.png$/);

    // 2) Second run with reuseConnection: true is idempotent
    const secondRun = await runMigration({ reuseConnection: true });
    if (secondRun.backupPath) backupPaths.push(secondRun.backupPath);
    assert.equal(secondRun.stats.uploaded, 0);
    assert.equal(secondRun.stats.postsUpdated, 0);
    assert.equal(secondRun.stats.usersUpdated, 0);
    assert.equal(connectMock.mock.callCount(), 0);
    assert.equal(disconnectMock.mock.callCount(), 0);

    // 3) Already-connected Mongoose (readyState === 1) skips connect & disconnect even when reuseConnection is omitted
    mongoose.connection.readyState = 1;
    const readyStateRun = await runMigration({ dryRun: true });
    assert.equal(readyStateRun.dryRun, true);
    assert.equal(connectMock.mock.callCount(), 0);
    assert.equal(disconnectMock.mock.callCount(), 0);

    // 4) CLI default (reuseConnection: false, readyState: 0) connects and always disconnects in finally
    mongoose.connection.readyState = 0;
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/newsfeed-test";
    const cliRun = await runMigration({ dryRun: true });
    assert.equal(cliRun.dryRun, true);
    assert.equal(connectMock.mock.callCount(), 1);
    assert.equal(disconnectMock.mock.callCount(), 1);

    // Even when bucketExists fails, CLI mode still disconnects in finally
    setMinioClient({
      ...storage.client,
      async bucketExists() {
        throw new Error("MinIO unavailable");
      },
    });
    await assert.rejects(() => runMigration({ dryRun: true }), /MinIO unavailable/);
    assert.equal(connectMock.mock.callCount(), 2);
    assert.equal(disconnectMock.mock.callCount(), 2);
  } finally {
    mongoose.connection.readyState = originalReadyState;
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) {
        delete process.env[key];
      }
    }
    for (const [key, val] of Object.entries(originalEnv)) {
      process.env[key] = val;
    }
    postUpdateMock.mock.restore();
    userUpdateMock.mock.restore();
    connectMock.mock.restore();
    disconnectMock.mock.restore();
    for (const filePath of backupPaths) {
      fs.rmSync(filePath, { force: true });
    }
  }
});
