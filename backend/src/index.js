import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, "../.env")
});
import { app } from "./app.js"
import connectDb from "./database/database.js";

const REQUIRED_ENV_VARS = [
    "MONGODB_URI",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
];

const missingEnv = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
    console.error(`Missing required environment variables: ${missingEnv.join(", ")}`);
    process.exit(1);
}

const PORT = Number(process.env.PORT) || 8000;

connectDb()
.then(() => {
    app.on("error", (error) => {
        console.error("Express app error:", error);
        throw error;
    });

    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server is running on port ${PORT}`);
    });

    const shutdown = async (signal) => {
        console.log(`${signal} received, shutting down gracefully...`);
        server.close(async () => {
            await mongoose.connection.close();
            process.exit(0);
        });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
})
.catch((error) => {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
});



