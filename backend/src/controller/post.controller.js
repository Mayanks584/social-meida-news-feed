/*
post controller 

step 1: dekhna hai user login hai ki nahi (req.user from auth middleware)
step 2: multer se video ya photo lena hai aur Cloudinary pe upload karke URL lena hai
step 3: database me Post document create karke save karna hai
*/

import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { Post } from "../model/post.model.js";
import { uploadoncloudinary } from "../utils/Cloudinary.js";

const newpostandvideo = asynchandler(async (req, res) => {
    const content = typeof req.body.content === "string" ? req.body.content : "";

    // 1. Files extract karna (multer fields se 'media', 'post' ya 'content')
    let filesToUpload = [];
    if (req.files) {
        if (Array.isArray(req.files.media)) {
            filesToUpload = filesToUpload.concat(req.files.media);
        }
        if (Array.isArray(req.files.post)) {
            filesToUpload = filesToUpload.concat(req.files.post);
        }
        if (Array.isArray(req.files.content)) {
            filesToUpload = filesToUpload.concat(req.files.content);
        }
    }

    // 2. Cloudinary pe upload karke URLs nikalna
    const mediaUrls = [];
    for (const file of filesToUpload) {
        const cloudinaryResponse = await uploadoncloudinary(file.path);
        if (cloudinaryResponse?.secure_url || cloudinaryResponse?.url) {
            mediaUrls.push(cloudinaryResponse.secure_url || cloudinaryResponse.url);
        }
    }

    if (filesToUpload.length > 0 && mediaUrls.length === 0) {
        throw new ApiError(500, "Failed to upload image/video to Cloudinary. Please check Cloudinary configuration.");
    }

    const trimmedContent = content?.trim() || "";

    // 3. Validation: kam se kam content ya media me se ek hona zaroori hai
    if (!trimmedContent && mediaUrls.length === 0) {
        throw new ApiError(400, "At least content or media (image/video) is required");
    }

    // 4. User ID check (auth middleware se req.user milega)
    const authorId = req.user?._id;
    if (!authorId) {
        throw new ApiError(401, "User must be logged in to create a post");
    }

    // 5. Database me post create karna
    const newPost = await Post.create({
        authorId,
        content: trimmedContent,
        media: mediaUrls,
    });

    if (!newPost) {
        throw new ApiError(500, "Something went wrong while creating the post");
    }

    return res.status(201).json(
        new apiresponse(201, newPost, "Post created successfully")
    );
});

const getallpost = asynchandler(async (req, res) => {
    const posts = await Post.find()
        .sort({ createdAt: -1 })
        .populate("authorId", "name username avatarUrl");

    return res.status(200).json(
        new apiresponse(200, { posts }, "Posts fetched successfully")
    );
});



// const deletepost = asynchandler(async(req,res)=>{

    


// })

export {
    newpostandvideo,
    getallpost,
};
