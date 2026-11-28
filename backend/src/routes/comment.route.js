import { Router } from "express";
import {
  updateComment,
  deleteComment,
} from "../controller/comment.controller.js";
import { auth } from "../middleware/Auth.middlerware.js";

const router = Router();

router.use(auth);

router.route("/:commentId").patch(updateComment).delete(deleteComment);

export default router;

