
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, "../../.env"),
});

const configureCloudinary = () => {
    const cloudName = process.env.CLOUD_NAME;
    const apiKey = process.env.CLOUD_API_KEY;
    const apiSecret = process.env.CLOUD_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error(
            "Cloudinary configuration is incomplete. Set CLOUD_NAME, CLOUD_API_KEY, and CLOUD_API_SECRET."
        );
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
    });
};

const uploadoncloudinary = async (localfilepath, resourceType = "auto") => {
    try {
        if (!localfilepath) {
            return null;
        }

        configureCloudinary();

        const options = {
            resource_type: resourceType,
            timeout: 180000,
        };

        const response =
            resourceType === "video"
                ? await cloudinary.uploader.upload_large(localfilepath, {
                      ...options,
                      chunk_size: 2000000,
                  })
                : await cloudinary.uploader.upload(localfilepath, options);

        if (fs.existsSync(localfilepath)) {
            fs.unlinkSync(localfilepath);
        }

        return response;
    } catch (error) {
        console.error("Cloudinary upload error:", error);

        if (fs.existsSync(localfilepath)) {
            fs.unlinkSync(localfilepath);
        }

        throw error;
    }
};

const deleteFromCloudinary = async (mediaUrl) => {
    try {
        if (!mediaUrl) return null;

        configureCloudinary();

        const resourceType = mediaUrl.includes("/video/upload/") ? "video" : "image";
        const match = mediaUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
        const publicId = match?.[1];
        if (!publicId) return null;

        return await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });
    } catch (error) {
        console.error("Cloudinary delete error:", error);
        return null;
    }
};

export { uploadoncloudinary, deleteFromCloudinary };