// basic sa dekhege ki multer kaise kam karega 


/// multer ki documentation pad li github wlae se 



import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/apierror.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const TEMP_UPLOAD_DIR = path.resolve(__dirname, "../../public/temp");
export const MAX_MEDIA_FILE_SIZE = 100 * 1024 * 1024; // 100MB per file

export function ensureTempUploadDir(dirPath = TEMP_UPLOAD_DIR) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  return dirPath;
}

export function sanitizeUploadFilename(originalName = "file") {
  const baseName = path.basename(String(originalName || "file"));
  return baseName.replace(/[^a-zA-Z0-9._-]/g, "_") || "file";
}

export function cleanupTempFiles(input) {
  if (!input) return;
  const list = Array.isArray(input) ? input : [input];
  for (const item of list) {
    const filePath = typeof item === "string" ? item : item?.path;
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Ignore temp file cleanup errors
      }
    }
  }
}

export function mediaFileFilter(req, file, cb) {
  const mimetype = String(file?.mimetype || "").toLowerCase();
  if (mimetype.startsWith("image/") || mimetype.startsWith("video/")) {
    return cb(null, true);
  }
  return cb(
    new ApiError(
      400,
      `Unsupported file type "${file?.mimetype || "unknown"}". Only image and video files are allowed.`
    )
  );
}

// Ensure the upload directory exists on startup (critical on fresh cloud deploys)
ensureTempUploadDir();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    try {
      cb(null, ensureTempUploadDir());
    } catch (error) {
      cb(error);
    }
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${sanitizeUploadFilename(file.originalname)}`);
  },
});

export const upload = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: {
    fileSize: MAX_MEDIA_FILE_SIZE,
  },
});