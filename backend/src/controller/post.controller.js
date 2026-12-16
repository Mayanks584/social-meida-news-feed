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
import { uploadToMinio, deleteFromMinio } from "../utils/minio.js";
import { cleanupTempFiles } from "../middleware/multer.js";
import User from "../model/user.model.js";
import { Like } from "../model/like.model.js";
import { Comment } from "../model/comment.model.js";
import { Follow } from "../model/follow.model.js";
import { Bookmark } from "../model/bookmark.model.js";
import { Notification } from "../model/notification.model.js";
import { assertValidObjectId } from "../utils/validation.js";
import { enrichPostsWithUserState } from "../utils/postEnrichment.js";
import { notifyMentionedUsers } from "../utils/notification.helper.js";

const newpostandvideo = asynchandler(async (req, res) => {
    const content = typeof req.body.content === "string" ? req.body.content : "";
    const trimmedContent = content?.trim() || "";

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

    if (filesToUpload.length > 4) {
        cleanupTempFiles(filesToUpload);
        throw new ApiError(400, "A post can have at most 4 media items");
    }

    // 2. Auth & payload validation before uploading media
    const authorId = req.user?._id;
    if (!authorId) {
        cleanupTempFiles(filesToUpload);
        throw new ApiError(401, "User must be logged in to create a post");
    }

    if (!trimmedContent && filesToUpload.length === 0) {
        throw new ApiError(400, "At least content or media (image/video) is required");
    }

    // 3. MinIO pe upload karke URLs nikalna
    const mediaUrls = [];
    try {
        for (const file of filesToUpload) {
            const uploaded = await uploadToMinio(file.path, {
                mimetype: file.mimetype,
                originalName: file.originalname,
                folder: "posts",
            });
            if (uploaded?.url) {
                mediaUrls.push(uploaded.url);
            }
        }
    } catch (err) {
        cleanupTempFiles(filesToUpload);
        await Promise.allSettled(mediaUrls.map((url) => deleteFromMinio(url)));
        throw new ApiError(
            500,
            err?.message ||
                "Failed to upload image/video to object storage. Please check MinIO configuration."
        );
    }

    if (filesToUpload.length > 0 && mediaUrls.length === 0) {
        cleanupTempFiles(filesToUpload);
        throw new ApiError(
            500,
            "Failed to upload image/video to object storage. Please check MinIO configuration."
        );
    }

    // 4. Database me post create karna
    let newPost;
    try {
        newPost = await Post.create({
            authorId,
            content: trimmedContent,
            media: mediaUrls,
        });
    } catch (err) {
        await Promise.allSettled(mediaUrls.map((url) => deleteFromMinio(url)));
        throw err;
    }

    if (!newPost) {
        throw new ApiError(500, "Something went wrong while creating the post");
    }

    await newPost.populate("authorId", "name username avatarUrl");

    await notifyMentionedUsers({
        text: trimmedContent,
        initiatorId: authorId,
        targetId: newPost._id,
    });

    const postData = {
        ...(typeof newPost.toObject === "function" ? newPost.toObject() : newPost),
        isLiked: false,
        isBookmarked: false,
    };

    return res.status(201).json(
        new apiresponse(201, postData, "Post created successfully")
    );
});

const getallpost = asynchandler(async (req, res) => {
    const { type = "for-you", cursor, limit } = req.query;
    const rawLimit = Number.parseInt(limit, 10);
    const parsedLimit = Math.min(50, Math.max(1, Number.isNaN(rawLimit) ? 20 : rawLimit));

    const filter = {};

    if (type === "following") {
        if (!req.user?._id) {
            return res.status(200).json(
                new apiresponse(
                    200,
                    { posts: [], nextCursor: null, hasMore: false },
                    "Posts fetched successfully"
                )
            );
        }

        const followeeIds = await Follow.find({
            followerId: req.user._id,
        }).distinct("followeeId");

        if (followeeIds.length === 0) {
            return res.status(200).json(
                new apiresponse(
                    200,
                    { posts: [], nextCursor: null, hasMore: false },
                    "Posts fetched successfully"
                )
            );
        }

        filter.authorId = { $in: followeeIds };
    }

    if (cursor) {
        assertValidObjectId(cursor, "cursor");
        filter._id = { $lt: cursor };
    }

    const docs = await Post.find(filter)
        .sort({ _id: -1 })
        .limit(parsedLimit + 1)
        .populate("authorId", "name username avatarUrl");

    const hasMore = docs.length > parsedLimit;
    const pageDocs = hasMore ? docs.slice(0, parsedLimit) : docs;
    const enrichedPosts = await enrichPostsWithUserState(pageDocs, req.user?._id);
    const nextCursor = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1]._id : null;

    return res.status(200).json(
        new apiresponse(
            200,
            { posts: enrichedPosts, nextCursor, hasMore },
            "Posts fetched successfully"
        )
    );
});

const getPostById = asynchandler(async (req, res) => {
    const postId = req.params.id;
    assertValidObjectId(postId, "post ID");

    const post = await Post.findById(postId).populate(
        "authorId",
        "name username avatarUrl"
    );

    if (!post) {
        throw new ApiError(404, "Post not found");
    }

    const [enrichedPost] = await enrichPostsWithUserState([post], req.user?._id);

    return res.status(200).json(
        new apiresponse(200, enrichedPost, "Post fetched successfully")
    );
});

/*

const deletepost = asynchandler(async(req,res)=>{   


    

   step 1-  check is the user is login or not - done by auth 

   step 2 -  check karo jo delete kar raha hai post vo same user ki hai ya nahi 

        post id == author id 

    

    const user = req.params.id

    const cuuser =await User.findById(user);

    if(!cuuser){
        throw new ApiError(200,"user not found")
    }

    const post = req.params.id

    const cpost = await Post.findById(post)

    if(!cpost){
        throw new ApiError(200,"post is not found")
    }

   

    if(cpost.authorId == cuuser.id){

         for (const url of cpost.media || []) {
        await deleteFromCloudinary(url);
    }
        await Post.deleteOne({authorId : cpost.authorId})

    }


    if(cpost){
        throw new ApiError(400,"post is not delete")
    }

    return res.status(200).json(
        new apiresponse(
            200,
            {},
            "post is deleted"
        )
    )

})
Your auth middleware already gives you the logged-in user at req.user._id, 

so you don't need User.findById(...) at all.

if (cpost) will ALWAYS throw "post is not delete" cpost is a JS variable in memory.

Deleting from MongoDB does not make cpost become null, so if (cpost) is always true and the res.status(200)

line is unreachable.

Post.deleteOne({ authorId: cpost.authorId }) deletes the wrong post If the user has 5 posts, 

this deletes the first post by that author in MongoDB—not necessarily the post they clicked delete on. Use await cpost.deleteOne() or await Post.findByIdAndDelete(postId).

Wrong error status codes & missing 403

ApiError(200, ...) sends 200 OK for an error; use 404 for not found and 403 when someone tries

to delete another user's post.


jo bhi mongo me store hote hai vo heamhsha ik object me sote hote hai 


In JavaScript, === / !== checks whether two objects are the exact same object in memory,

not whether they have the same characters inside:

Calling .toString() turns both into plain strings ("6735abc123"), so !== compares the actual ID text.
*/


const deletepost = asynchandler(async(req,res)=>{
    const post = req.params.id
    assertValidObjectId(post, "post ID");

    const findpost = await Post.findById(post)

    if(!findpost){
        throw new ApiError(404,"Post not found")
    }

    if (findpost.authorId.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "you are not allowed to delete that post");
    }

    for(const url of findpost.media || []){
        await deleteFromMinio(url);
    }

    const postComments = await Comment.find({ postId: findpost._id }).select("_id").lean();
    const commentIds = postComments.map((c) => c._id);

    await Promise.all([
        Comment.deleteMany({ postId: findpost._id }),
        Like.deleteMany({ targetType: "post", targetId: findpost._id }),
        commentIds.length > 0
            ? Like.deleteMany({ targetType: "comment", targetId: { $in: commentIds } })
            : Promise.resolve(),
        Bookmark.deleteMany({ postId: findpost._id }),
        Notification.deleteMany({ targetId: findpost._id }),
        findpost.deleteOne(),
    ]);

    return res.status(200).json(
        new apiresponse(
            200,
            {},
            "post is deleted"
        )
    )
})

// const likebyuser = asynchandler(async(req,res)=>{

//     const { targetId, targetType = "post"}=  req.body

//     const user = await Like.findOneAndDelete({
//         userId:req.user._id,
//         targetId,
//         targetType
//     })

//     if(user){s
//         await Like.findById(
//             req.user._id,
//             {
                
//                     $inc: {
//                         likeCount:-1
//                     }
//     },{
//         returnDocument:'after'
//     }
// )
//     }

//    const like = await Like.create(
//          req.user._id,
//             {
                
//                     $inc: {
//                         likeCount:1
//                     }
//     },{
//         returnDocument:'after'
//     }

//     )

//     return res.status(200).json(
//         new apiresponse(
//             200,
//             like,
//             "like sucessfully "
//         )
//     )


// })



export {
    newpostandvideo,
    getallpost,
    getPostById,
    deletepost,

};
