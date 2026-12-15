// basic sa dekhege ki multer kaise kam karega 


/// multer ki documentation pad li github wlae se 



import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const TEMP_UPLOAD_DIR = path.resolve(__dirname, "../../public/temp");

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

export const upload = multer({ storage });