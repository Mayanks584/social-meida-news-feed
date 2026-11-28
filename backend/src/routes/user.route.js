import { Router } from "express";

import {
    register,
    loginuser,
    changepassword,
    getCurrentUser,
    updateProfile,
    userprofile,
    logout,
} from "../controller/user.controller.js";

import {
    newpostandvideo,
    getallpost,
    getPostById,
    deletepost,

    
} from "../controller/post.controller.js"

import {
    searchuser,
} from "../controller/searchuser.controller.js"

import {
    toggleFollow,
    getFollowers,
    getFollowing,
    getSuggestedUsers,
} from "../controller/follow.controller.js"

import {
    addComment,
    getCommentsByPost,
} from "../controller/comment.controller.js"

import {auth, optionalAuth} from "../middleware/Auth.middlerware.js"

import { upload } from "../middleware/multer.js"

const router = Router();

router.route("/register").post(register)

router.route("/login").post(loginuser)

router.route("/post").post(
    auth,
    upload.fields([
        {
            name: "media",
            maxCount: 5,
        },
        {
            name: "post",
            maxCount: 5,
        },
        {
            name: "content",
            maxCount: 5,
        },
    ]),
    newpostandvideo
);

    router.route("/changepassword").post(auth,changepassword)
    router.route("/current-user").get(auth, getCurrentUser);
    router.route("/profile").patch(auth, upload.single("avatar"), updateProfile);

    router.route("/feed").get(optionalAuth, getallpost);
    router.route("/post").get(optionalAuth, getallpost);

    router.route("/search").get(searchuser);
    router.route("/search/users").get(searchuser);
    router.route("/suggested").get(optionalAuth, getSuggestedUsers);
    router.route("/profile/:id").get(optionalAuth, userprofile);

    router.route("/:id/follow").post(auth, toggleFollow);
    router.route("/:id/followers").get(optionalAuth, getFollowers);
    router.route("/:id/following").get(optionalAuth, getFollowing);

    router.route("/logout").post(auth, logout);

    router.route("/posts/:id").get(optionalAuth, getPostById).delete(auth, deletepost);
    router.route("/posts/:postId/comments").get(optionalAuth, getCommentsByPost).post(auth, addComment);

export default router

