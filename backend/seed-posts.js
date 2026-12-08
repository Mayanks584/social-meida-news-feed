import dotenv from "dotenv";
import fs from "fs/promises";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import { Post } from "./src/model/post.model.js";
import { User } from "./src/model/user.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_MARKDOWN_PATH = path.resolve(__dirname, "..", "post.md");
const VALID_POST_TYPES = new Set(["text+image", "text-only", "image-only"]);
const MAX_BIO_LENGTH = 160;
const MAX_CONTENT_LENGTH = 280;
const MAX_MEDIA_ITEMS = 4;

/**
 * Parse CLI arguments supported by seed-posts.js.
 * @param {string[]} argv
 * @returns {{ dryRun: boolean, help: boolean, filePath: string }}
 */
function parseCliArgs(argv) {
  let dryRun = false;
  let help = false;
  let filePath = DEFAULT_MARKDOWN_PATH;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--file") {
      const next = argv[i + 1];
      if (!next || next.startsWith("-")) {
        throw new Error("Missing path value after --file");
      }
      filePath = path.resolve(process.cwd(), next);
      i += 1;
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  return { dryRun, help, filePath };
}

/**
 * Print CLI usage instructions.
 */
function printUsage() {
  console.log(`Usage: node backend/seed-posts.js [options]

Options:
  --dry-run       Parse and validate post.md without connecting to MongoDB
  --file <path>   Override path to source markdown file (default: ../post.md)
  -h, --help      Show this help message
`);
}

/**
 * Extract and parse the first ```json fenced block under a given level-2 heading.
 * @param {string} markdown
 * @param {string} heading
 * @returns {unknown[]}
 */
function extractSectionJsonArray(markdown, heading) {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headingRegex = new RegExp(`^##\\s+${escapedHeading}\\s*$`, "m");
  const headingMatch = headingRegex.exec(markdown);

  if (!headingMatch) {
    throw new Error(`Missing required section "## ${heading}" in post.md`);
  }

  const afterHeading = markdown.slice(headingMatch.index + headingMatch[0].length);
  const nextHeadingMatch = /^##\s+/m.exec(afterHeading);
  const sectionBody = nextHeadingMatch
    ? afterHeading.slice(0, nextHeadingMatch.index)
    : afterHeading;

  const jsonFenceRegex = /```json\s*\r?\n([\s\S]*?)\r?\n```/;
  const fenceMatch = jsonFenceRegex.exec(sectionBody);

  if (!fenceMatch) {
    throw new Error(`Missing \`\`\`json code block under "## ${heading}"`);
  }

  let parsed;
  try {
    parsed = JSON.parse(fenceMatch[1]);
  } catch (err) {
    throw new Error(`Invalid JSON under "## ${heading}": ${err.message}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`JSON under "## ${heading}" must be an array`);
  }

  return parsed;
}

/**
 * Validate an HTTP(S) URL string.
 * @param {string} value
 * @returns {boolean}
 */
function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Escape special regular-expression characters in a literal string.
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validate and normalize parsed users and posts against schema and format rules.
 * Throws an Error listing all validation failures if any check fails.
 * @param {unknown[]} rawUsers
 * @param {unknown[]} rawPosts
 */
function validateDataset(rawUsers, rawPosts) {
  const errors = [];

  if (rawUsers.length === 0) {
    errors.push("Users array cannot be empty.");
  }
  if (rawPosts.length === 0) {
    errors.push("Posts array cannot be empty.");
  }

  const seenUsernames = new Set();
  const seenEmails = new Set();
  const users = [];

  rawUsers.forEach((rawUser, idx) => {
    const label = `User[${idx}]`;
    if (!rawUser || typeof rawUser !== "object") {
      errors.push(`${label}: entry must be an object.`);
      return;
    }

    const username =
      typeof rawUser.username === "string" ? rawUser.username.trim().toLowerCase() : "";
    const name = typeof rawUser.name === "string" ? rawUser.name.trim() : "";
    const email =
      typeof rawUser.email === "string" ? rawUser.email.trim().toLowerCase() : "";
    const bio = rawUser.bio === undefined ? "" : rawUser.bio;
    const avatarUrl = rawUser.avatarUrl === undefined ? "" : rawUser.avatarUrl;

    if (!username) errors.push(`${label}: "username" must be a non-empty string.`);
    if (!name) errors.push(`${label}: "name" must be a non-empty string.`);
    if (!email || !email.includes("@")) {
      errors.push(`${label}: "email" must be a valid email string.`);
    }

    if (username) {
      if (seenUsernames.has(username)) {
        errors.push(`${label}: duplicate username "${username}".`);
      }
      seenUsernames.add(username);
    }

    if (email) {
      if (seenEmails.has(email)) {
        errors.push(`${label}: duplicate email "${email}".`);
      }
      seenEmails.add(email);
    }

    if (typeof bio !== "string") {
      errors.push(`${label} (@${username || idx}): "bio" must be a string.`);
    } else if (bio.trim().length > MAX_BIO_LENGTH) {
      errors.push(
        `${label} (@${username || idx}): "bio" exceeds ${MAX_BIO_LENGTH} chars (${bio.trim().length}).`
      );
    }

    if (typeof avatarUrl !== "string") {
      errors.push(`${label} (@${username || idx}): "avatarUrl" must be a string.`);
    } else if (avatarUrl.trim() && !isValidHttpUrl(avatarUrl.trim())) {
      errors.push(`${label} (@${username || idx}): invalid "avatarUrl" "${avatarUrl}".`);
    }

    users.push({
      username,
      name,
      email,
      bio: typeof bio === "string" ? bio.trim() : "",
      avatarUrl: typeof avatarUrl === "string" ? avatarUrl.trim() : "",
    });
  });

  const seenPostIds = new Set();
  const seenContents = new Map();
  const seenMediaUrls = new Map();
  const posts = [];

  rawPosts.forEach((rawPost, idx) => {
    const postId =
      rawPost && typeof rawPost === "object" && typeof rawPost.id === "string" && rawPost.id.trim()
        ? rawPost.id.trim()
        : `Post[${idx}]`;

    if (!rawPost || typeof rawPost !== "object") {
      errors.push(`${postId}: entry must be an object.`);
      return;
    }

    if (typeof rawPost.id === "string" && rawPost.id.trim()) {
      if (seenPostIds.has(postId)) {
        errors.push(`${postId}: duplicate post id.`);
      }
      seenPostIds.add(postId);
    }

    const authorUsername =
      typeof rawPost.authorUsername === "string"
        ? rawPost.authorUsername.trim().toLowerCase()
        : "";
    const category =
      typeof rawPost.category === "string" ? rawPost.category.trim() : "";
    const type = typeof rawPost.type === "string" ? rawPost.type.trim() : "";

    if (!authorUsername) {
      errors.push(`${postId}: "authorUsername" must be a non-empty string.`);
    } else if (!seenUsernames.has(authorUsername)) {
      errors.push(`${postId}: unknown authorUsername "@${authorUsername}".`);
    }

    if (!category) {
      errors.push(`${postId}: "category" must be a non-empty string.`);
    }

    if (!VALID_POST_TYPES.has(type)) {
      errors.push(
        `${postId}: invalid "type" "${type}" (expected text+image, text-only, or image-only).`
      );
    }

    if (typeof rawPost.content !== "string") {
      errors.push(`${postId}: "content" must be a string.`);
    }
    const content = typeof rawPost.content === "string" ? rawPost.content.trim() : "";
    if (content.length > MAX_CONTENT_LENGTH) {
      errors.push(
        `${postId}: "content" exceeds ${MAX_CONTENT_LENGTH} chars (${content.length}).`
      );
    }

    if (!Array.isArray(rawPost.media)) {
      errors.push(`${postId}: "media" must be an array.`);
    }
    const media = Array.isArray(rawPost.media)
      ? rawPost.media.map((m) => (typeof m === "string" ? m.trim() : m))
      : [];

    if (media.length > MAX_MEDIA_ITEMS) {
      errors.push(
        `${postId}: "media" exceeds maximum of ${MAX_MEDIA_ITEMS} items (${media.length}).`
      );
    }

    media.forEach((url, mediaIdx) => {
      if (typeof url !== "string" || !url || !isValidHttpUrl(url)) {
        errors.push(`${postId}: media[${mediaIdx}] is not a valid HTTP(S) URL.`);
        return;
      }

      const previousOwner = seenMediaUrls.get(url);
      if (previousOwner === postId) {
        errors.push(`${postId}: duplicate media URL within same post ("${url}").`);
      } else if (previousOwner) {
        errors.push(
          `${postId}: duplicate media URL "${url}" already used by ${previousOwner}.`
        );
      } else {
        seenMediaUrls.set(url, postId);
      }
    });

    if (rawPost.tags !== undefined && !Array.isArray(rawPost.tags)) {
      errors.push(`${postId}: "tags" must be an array of strings if provided.`);
    }
    const tags = Array.isArray(rawPost.tags)
      ? rawPost.tags
          .filter((tag) => typeof tag === "string" && tag.trim().length > 0)
          .map((tag) => tag.trim())
      : [];

    const hasContent = content.length > 0;
    const hasMedia = media.length > 0;

    if (hasContent) {
      const normalizedContent = content.toLowerCase();
      const previousOwner = seenContents.get(normalizedContent);
      if (previousOwner) {
        errors.push(
          `${postId}: duplicate content already used by ${previousOwner}.`
        );
      } else {
        seenContents.set(normalizedContent, postId);
      }
    }

    // Enforce Post schema requirement: at least text content or 1 media item.
    if (!hasContent && !hasMedia) {
      errors.push(`${postId}: post must have non-empty "content" or "media.length > 0".`);
    }

    if (type === "text+image" && (!hasContent || !hasMedia)) {
      errors.push(`${postId}: "text+image" requires both non-empty content and media.`);
    } else if (type === "text-only" && (!hasContent || hasMedia)) {
      errors.push(`${postId}: "text-only" requires non-empty content and empty media.`);
    } else if (type === "image-only" && (hasContent || !hasMedia)) {
      errors.push(`${postId}: "image-only" requires empty content and >= 1 media URL.`);
    }

    posts.push({
      id: postId,
      authorUsername,
      category,
      type,
      content,
      media,
      tags,
    });
  });

  if (errors.length > 0) {
    throw new Error(`Validation failed with ${errors.length} error(s):\n- ${errors.join("\n- ")}`);
  }

  return { users, posts };
}

/**
 * Load, parse, and validate users and posts from a markdown file.
 * @param {string} markdownPath
 */
async function loadAndValidateMarkdown(markdownPath) {
  const markdown = await fs.readFile(markdownPath, "utf8");
  const rawUsers = extractSectionJsonArray(markdown, "Users");
  const rawPosts = extractSectionJsonArray(markdown, "Posts");
  return validateDataset(rawUsers, rawPosts);
}

/**
 * Print a clean summary breakdown of users, categories, post types, and posts.
 * @param {string} markdownPath
 * @param {Array} users
 * @param {Array} posts
 */
function printDryRunSummary(markdownPath, users, posts) {
  const postCountByAuthor = new Map();
  const countByCategory = new Map();
  const countByType = new Map([
    ["text+image", 0],
    ["text-only", 0],
    ["image-only", 0],
  ]);

  for (const post of posts) {
    postCountByAuthor.set(
      post.authorUsername,
      (postCountByAuthor.get(post.authorUsername) || 0) + 1
    );
    countByCategory.set(post.category, (countByCategory.get(post.category) || 0) + 1);
    countByType.set(post.type, (countByType.get(post.type) || 0) + 1);
  }

  console.log(`Source: ${markdownPath}`);
  console.log(`\nUsers (${users.length}):`);
  for (const user of users) {
    const count = postCountByAuthor.get(user.username) || 0;
    console.log(
      `  - @${user.username} | ${user.name} <${user.email}> | bio=${user.bio.length} chars | posts=${count}`
    );
  }

  console.log(`\nCategories (${countByCategory.size}):`);
  for (const [category, count] of countByCategory.entries()) {
    console.log(`  - ${category}: ${count}`);
  }

  console.log(`\nPost Types (${posts.length} total):`);
  for (const [type, count] of countByType.entries()) {
    console.log(`  - ${type}: ${count}`);
  }

  console.log(`\nPosts (${posts.length}):`);
  for (const post of posts) {
    const preview =
      post.content.length > 0
        ? `"${post.content.slice(0, 72)}${post.content.length > 72 ? "..." : ""}" (${post.content.length} chars)`
        : "(empty content — image-only)";
    console.log(
      `  - [${post.id}] @${post.authorUsername} | ${post.category} | ${post.type} | media=${post.media.length} | ${preview}`
    );
  }

  console.log("\nDry run passed: validation succeeded with 0 MongoDB connections or writes.");
}

/**
 * Connect to MongoDB, upsert users by username/email, and insert posts idempotently.
 * @param {Array} users
 * @param {Array} posts
 */
async function seedDatabase(users, posts) {
  dotenv.config({ path: path.resolve(__dirname, ".env") });

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined in environment or backend/.env");
  }

  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || "PulseWireSeed123!";
  let usersCreated = 0;
  let usersExisting = 0;
  let postsCreated = 0;
  let postsSkipped = 0;

  console.log("Connecting to MongoDB...");
  await mongoose.connect(mongoUri);
  console.log("MongoDB connected.");

  try {
    const userByUsername = new Map();

    for (const userData of users) {
      let user = await User.findOne({
        $or: [{ username: userData.username }, { email: userData.email }],
      });

      if (!user) {
        user = await User.create({
          username: userData.username,
          name: userData.name,
          email: userData.email,
          password: defaultPassword,
          avatarUrl: userData.avatarUrl,
          bio: userData.bio,
        });
        usersCreated += 1;
        console.log(`Created user: @${user.username}`);
      } else {
        usersExisting += 1;
        console.log(`Existing user: @${user.username}`);
      }

      userByUsername.set(userData.username, user);
    }

    for (const postData of posts) {
      const author = userByUsername.get(postData.authorUsername);
      if (!author) {
        throw new Error(
          `Resolved user missing for post ${postData.id} (@${postData.authorUsername})`
        );
      }

      const duplicateConditions = [];
      if (postData.content.length > 0) {
        duplicateConditions.push({
          content: {
            $regex: new RegExp(`^${escapeRegExp(postData.content)}$`, "i"),
          },
        });
      }
      if (postData.media.length > 0) {
        duplicateConditions.push({
          media: { $in: postData.media },
        });
      }

      const existingPost =
        duplicateConditions.length > 0
          ? await Post.findOne({ $or: duplicateConditions }).select("_id content media")
          : null;

      if (!existingPost) {
        await Post.create({
          authorId: author._id,
          content: postData.content,
          media: postData.media,
          tags: postData.tags,
        });
        postsCreated += 1;
        console.log(`Inserted ${postData.id} (@${postData.authorUsername}, ${postData.type})`);
      } else {
        postsSkipped += 1;
        const matchedReasons = [];
        if (
          postData.content.length > 0 &&
          typeof existingPost.content === "string" &&
          existingPost.content.trim().toLowerCase() === postData.content.toLowerCase()
        ) {
          matchedReasons.push("matching content");
        }
        if (
          Array.isArray(existingPost.media) &&
          postData.media.some((url) => existingPost.media.includes(url))
        ) {
          matchedReasons.push("matching media URL");
        }
        const reasonText =
          matchedReasons.length > 0 ? matchedReasons.join(" & ") : "existing record";
        console.log(
          `Skipped duplicate ${postData.id} (@${postData.authorUsername}): ${reasonText} (existing _id=${existingPost._id})`
        );
      }
    }

    console.log("\nSeed complete:");
    console.log(`  Users created: ${usersCreated}, existing: ${usersExisting}`);
    console.log(`  Posts created: ${postsCreated}, skipped: ${postsSkipped}`);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
}

async function main() {
  const { dryRun, help, filePath } = parseCliArgs(process.argv.slice(2));
  if (help) {
    printUsage();
    return;
  }

  const { users, posts } = await loadAndValidateMarkdown(filePath);

  if (dryRun) {
    printDryRunSummary(filePath, users, posts);
    return;
  }

  await seedDatabase(users, posts);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});

