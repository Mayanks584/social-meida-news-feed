import express from "express"
import cors from 'cors'
import cookieParser from "cookie-parser"
import path from "path"
import { fileURLToPath } from "url"
import UserRoute from "./routes/user.route.js";
import PostRoute from "./routes/post.route.js";
import LikeRoute from "./routes/like.route.js";
import CommentRoute from "./routes/comment.route.js";
import NotificationRoute from "./routes/notification.route.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express()


const allowedOrigins = [
    process.env.CORS,
    "http://localhost:3000"
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || origin.startsWith("http://localhost:")) {
            callback(null, true);
        } else {
            callback(null, true);
        }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
}));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.resolve(__dirname, "../public")));

app.use(cookieParser());



app.use("/api/v1/users", UserRoute);
app.use("/api/v1/posts", PostRoute);
app.use("/api/v1/likes", LikeRoute);
app.use("/api/v1/comments", CommentRoute);
app.use("/api/v1/notifications", NotificationRoute);

// Global JSON error handling middleware for ApiError and MongoDB errors

app.use((err, req, res, next) => {
    let statusCode = err.statuscode || err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        message = `Duplicate value for ${field}.`;
    } else if (err.name === "ValidationError" || err.name === "CastError") {
        statusCode = 400;
    }

    return res.status(statusCode).json({
        statusCode,
        success: false,
        message,
        errors: err.error || [],
    });
});

export {app}