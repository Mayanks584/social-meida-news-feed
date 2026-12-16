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
import { runMigration } from "../scripts/migrate-media-to-minio.js";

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

        if (
            String(process.env.AUTO_MIGRATE_MEDIA_ON_START || "")
                .trim()
                .toLowerCase() === "true"
        ) {
            void (async () => {
                try {
                    console.log("AUTO_MIGRATE_MEDIA_ON_START=true: starting background media migration...");
                    const result = await runMigration({ reuseConnection: true });
                    console.log("Startup media migration summary:", {
                        postsUpdated: result?.stats?.postsUpdated ?? 0,
                        usersUpdated: result?.stats?.usersUpdated ?? 0,
                        uploaded: result?.stats?.uploaded ?? 0,
                        reusedExistingMinio: result?.stats?.reusedExistingMinio ?? 0,
                        failedCount: result?.stats?.failedCount ?? 0,
                    });
                } catch (error) {
                    console.error(
                        "Startup media migration failed (server stays up):",
                        error
                    );
                }
            })();
        }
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



