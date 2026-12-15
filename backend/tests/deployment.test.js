import test, { before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { app, parseAllowedOrigins, isOriginAllowed } from "../src/app.js";
import { getCookieOptions } from "../src/controller/user.controller.js";
import {
  TEMP_UPLOAD_DIR,
  ensureTempUploadDir,
  sanitizeUploadFilename,
} from "../src/middleware/multer.js";

let server;
let baseUrl;
const originalCors = process.env.CORS;
const originalNodeEnv = process.env.NODE_ENV;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

afterEach(() => {
  if (originalCors === undefined) {
    delete process.env.CORS;
  } else {
    process.env.CORS = originalCors;
  }
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }
});

test("Health endpoints (/, /health, /api/v1/health) return 200 OK JSON", async () => {
  for (const route of ["/", "/health", "/api/v1/health"]) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, `${route} should return 200`);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "newsfeed-backend");
  }
});

test("CORS parser and matcher handle multiple origins, trailing slashes, and Vercel preview wildcards", () => {
  const origins = parseAllowedOrigins(" https://newsfeed.vercel.app/ , https://newsfeed-*.vercel.app ");
  assert.deepEqual(origins, ["https://newsfeed.vercel.app", "https://newsfeed-*.vercel.app"]);

  assert.equal(
    isOriginAllowed("https://newsfeed.vercel.app", {
      nodeEnv: "production",
      allowedOrigins: origins,
    }),
    true
  );
  assert.equal(
    isOriginAllowed("https://newsfeed-git-main-user.vercel.app/", {
      nodeEnv: "production",
      allowedOrigins: origins,
    }),
    true
  );
  assert.equal(
    isOriginAllowed("https://evil.example.com", {
      nodeEnv: "production",
      allowedOrigins: origins,
    }),
    false
  );
  assert.equal(
    isOriginAllowed(undefined, {
      nodeEnv: "production",
      allowedOrigins: origins,
    }),
    true
  );
});

test("CORS HTTP middleware allows configured origin and blocks disallowed origin in production", async () => {
  process.env.NODE_ENV = "production";
  process.env.CORS = "https://my-site.vercel.app,https://my-site-*.vercel.app";

  const allowedRes = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://my-site.vercel.app" },
  });
  assert.equal(allowedRes.status, 200);
  assert.equal(allowedRes.headers.get("access-control-allow-origin"), "https://my-site.vercel.app");
  assert.equal(allowedRes.headers.get("access-control-allow-credentials"), "true");

  const previewRes = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://my-site-pr-42.vercel.app" },
  });
  assert.equal(previewRes.status, 200);
  assert.equal(previewRes.headers.get("access-control-allow-origin"), "https://my-site-pr-42.vercel.app");

  const blockedRes = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://unauthorized-site.com" },
  });
  assert.equal(blockedRes.status, 403);
  const blockedBody = await blockedRes.json();
  assert.equal(blockedBody.success, false);
});

test("getCookieOptions adapts securely for cross-origin HTTPS vs local HTTP", () => {
  process.env.NODE_ENV = "production";
  assert.deepEqual(getCookieOptions({ headers: {} }), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });

  process.env.NODE_ENV = "development";
  assert.deepEqual(getCookieOptions({ headers: { "x-forwarded-proto": "https" } }), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });

  assert.deepEqual(getCookieOptions({ secure: false, headers: {} }), {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });
});

test("multer temp upload helper ensures missing directories exist and sanitizes filenames", () => {
  assert.equal(fs.existsSync(TEMP_UPLOAD_DIR), true);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "newsfeed-multer-"));
  const nestedTarget = path.join(tmpRoot, "public", "temp");
  try {
    assert.equal(fs.existsSync(nestedTarget), false);
    ensureTempUploadDir(nestedTarget);
    assert.equal(fs.existsSync(nestedTarget), true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  assert.equal(sanitizeUploadFilename("../../my photo (1).png"), "my_photo__1_.png");
  assert.equal(sanitizeUploadFilename(""), "file");
});
