import { Router } from "express";
import {
  newpostandvideo,
  getallpost,
  getPostById,
  deletepost,
} from "../controller/post.controller.js";
import {
  addComment,
  getCommentsByPost,
  updateComment,
  deleteComment,
} from "../controller/comment.controller.js";
import { auth, optionalAuth } from "../middleware/Auth.middlerware.js";
import { upload } from "../middleware/multer.js";

const router = Router();

const postMediaUpload = upload.fields([
  { name: "media", maxCount: 5 },
  { name: "post", maxCount: 5 },
  { name: "content", maxCount: 5 },
]);

router.route("/feed").get(optionalAuth, getallpost);

router
  .route("/")
  .get(optionalAuth, getallpost)
  .post(auth, postMediaUpload, newpostandvideo);

router
  .route("/:id")
  .get(optionalAuth, getPostById)
  .delete(auth, deletepost);

router
  .route("/:postId/comments")
  .get(optionalAuth, getCommentsByPost)
  .post(auth, addComment);

router
  .route("/:postId/comments/:commentId")
  .patch(auth, updateComment)
  .delete(auth, deleteComment);

export default router;

