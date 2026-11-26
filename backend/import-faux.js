import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, ".env") });

import mongoose from "mongoose";
import { User } from "./src/model/user.model.js";
import { Post } from "./src/model/post.model.js";

const FAUX_BASE = "https://research-api.faux.social/v1";
const API_KEY = process.env.FAUX_API_KEY;

if (!API_KEY) {
    console.error("FAUX_API_KEY is not defined in .env");
    process.exit(1);
}

const headers = {
    Authorization: `Bearer ${API_KEY}`,
};

async function fetchFaux(endpoint) {
    const res = await fetch(`${FAUX_BASE}/${endpoint}`, { headers });
    if (!res.ok) {
        throw new Error(`Failed to fetch ${endpoint}: ${res.status} ${res.statusText}`);
    }
    return await res.json();
}

async function importData() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB connected successfully!");

        console.log("Fetching posts from Faux Social API...");
        const postsResponse = await fetchFaux("posts?limit=15");
        const fauxPosts = postsResponse.data || [];
        console.log(`Fetched ${fauxPosts.length} posts from Faux API.`);

        // Step 1: Collect unique author IDs
        const authorIds = [...new Set(fauxPosts.map((p) => p.author_id).filter(Boolean))];
        console.log(`Found ${authorIds.length} unique authors to fetch.`);

        // Step 2: Fetch and upsert users in MongoDB
        const authorMap = new Map(); // faux author_id -> mongo User document

        for (const authorId of authorIds) {
            try {
                console.log(`Fetching profile for author_id: ${authorId}...`);
                const author = await fetchFaux(`users/${authorId}`);

                const baseUsername = (author.username || `user_${authorId}`)
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, "");

                let user = await User.findOne({
                    $or: [{ username: baseUsername }, { email: `${baseUsername}@faux.social` }]
                });

                if (!user) {
                    user = await User.create({
                        username: baseUsername,
                        name: author.display_name || author.username || "Faux User",
                        email: `${baseUsername}@faux.social`,
                        password: "FauxUser123!",
                        avatarUrl: author.avatar_url || "",
                        bio: author.bio ? author.bio.slice(0, 160) : "",
                    });
                    console.log(`Created new user: @${user.username} (${user.name})`);
                } else {
                    console.log(`Existing user found: @${user.username}`);
                }

                authorMap.set(authorId, user);
            } catch (err) {
                console.error(`Error fetching/saving author ${authorId}:`, err.message);
            }
        }

        // Step 3: Insert posts connected to users
        let importedPostsCount = 0;
        for (const fp of fauxPosts) {
            const author = authorMap.get(fp.author_id);
            if (!author) {
                console.warn(`Skipping post ${fp.id}: author not found in map.`);
                continue;
            }

            const media = [];
            if (fp.has_image && fp.image_url) {
                media.push(fp.image_url);
            }

            // Check if post already exists to prevent duplicate imports
            const existingPost = await Post.findOne({
                authorId: author._id,
                content: fp.content || "",
            });

            if (!existingPost) {
                await Post.create({
                    authorId: author._id,
                    content: fp.content || "",
                    media,
                    likeCount: fp.likes || 0,
                    commentCount: fp.comments || 0,
                });
                importedPostsCount++;
            }
        }

        console.log(`\nImport complete!`);
        console.log(`- Authors resolved: ${authorMap.size}`);
        console.log(`- New posts imported: ${importedPostsCount}`);

    } catch (error) {
        console.error("Import failed:", error);
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected.");
    }
}

importData();
