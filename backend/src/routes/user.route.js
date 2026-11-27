import { Router } from "express";

import {
    register,
    loginuser,
    changepassword,
    userprofile,
    logout,
} from "../controller/user.controller.js";

import {
    newpostandvideo,
    getallpost,
    deletepost,

    
} from "../controller/post.controller.js"

import {
    searchuser,
} from "../controller/searchuser.controller.js"

import {auth} from "../middleware/Auth.middlerware.js"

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

    router.route("/feed").get(getallpost);
    router.route("/post").get(getallpost);

    router.route("/search").get(searchuser);
    router.route("/search/users").get(searchuser);
    router.route("/profile/:id").get(userprofile);

    router.route("/logout").post(auth, logout);

    router.route("/posts/:id").delete(auth, deletepost);

export default router

