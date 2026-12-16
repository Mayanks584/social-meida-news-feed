import express from "express"
import cors from 'cors'
import cookieParser from "cookie-parser"
import mongoose from "mongoose"
import path from "path"
import { fileURLToPath } from "url"
import UserRoute from "./routes/user.route.js";
import PostRoute from "./routes/post.route.js";
import LikeRoute from "./routes/like.route.js";
import CommentRoute from "./routes/comment.route.js";
import NotificationRoute from "./routes/notification.route.js";
import MediaRoute from "./routes/media.route.js";
import { cleanupTempFiles } from "./middleware/multer.js";
import { ApiError } from "./utils/apierror.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const normalizeOrigin = (origin = "") => origin.trim().replace(/\/+$/, "");

export function parseAllowedOrigins(rawCors = process.env.CORS || process.env.CORS_ORIGIN || "") {
    return String(rawCors)
        .split(",")
        .map(normalizeOrigin)
        .filter(Boolean);
}

const matchesOriginPattern = (origin, pattern) => {
    if (pattern === "*") return true;
    if (!pattern.includes("*")) return origin === pattern;
    const escaped = pattern
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, "[^/]+");
    return new RegExp(`^${escaped}$`).test(origin);
};

export function isOriginAllowed(origin, options = {}) {
    if (!origin) return true;

    const normalized = normalizeOrigin(origin);
    const isProduction = (options.nodeEnv ?? process.env.NODE_ENV) === "production";
    const configured = options.allowedOrigins ?? parseAllowedOrigins();

    if (!isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
        return true;
    }

    if (configured.some((pattern) => matchesOriginPattern(normalized, pattern))) {
        return true;
    }

    return !isProduction && configured.length === 0;
}

const app = express()

app.set("trust proxy", 2);

app.use(cors({
    origin: function (origin, callback) {
        if (isOriginAllowed(origin)) {
            callback(null, true);
        } else {
            callback(new ApiError(403, `Origin ${origin} not allowed by CORS`));
        }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
    optionsSuccessStatus: 204,
}));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.resolve(__dirname, "../public")));

app.use(cookieParser());

const DB_STATES = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
};

const healthHandler = (_req, res) => {
    const database = DB_STATES[mongoose.connection.readyState] || "unknown";
    return res.status(200).json({
        status: "ok",
        service: "newsfeed-backend",
        database,
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
};

app.get("/", healthHandler);
app.get("/health", healthHandler);
app.get("/api/v1/health", healthHandler);



app.use("/api/v1/users", UserRoute);
app.use("/api/v1/posts", PostRoute);
app.use("/api/v1/likes", LikeRoute);
app.use("/api/v1/comments", CommentRoute);
app.use("/api/v1/notifications", NotificationRoute);
app.use("/api/v1/media", MediaRoute);

function cleanupRequestTempFiles(req) {
    const candidates = [];
    if (req?.file) candidates.push(req.file);
    if (Array.isArray(req?.files)) {
        candidates.push(...req.files);
    } else if (req?.files && typeof req.files === "object") {
        for (const group of Object.values(req.files)) {
            if (Array.isArray(group)) candidates.push(...group);
        }
    }
    cleanupTempFiles(candidates);
}

// Global JSON error handling middleware for ApiError and MongoDB errors

app.use((err, req, res, next) => {
    cleanupRequestTempFiles(req);

    let statusCode = err.statuscode || err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        message = `Duplicate value for ${field}.`;
    } else if (err.name === "ValidationError" || err.name === "CastError") {
        statusCode = 400;
    } else if (err.name === "MulterError") {
        if (err.code === "LIMIT_FILE_SIZE") {
            statusCode = 413;
            message = "File size exceeds the 100MB upload limit.";
        } else {
            statusCode = 400;
        }
    }

    return res.status(statusCode).json({
        statusCode,
        success: false,
        message,
        errors: err.error || [],
    });
});

export {app}