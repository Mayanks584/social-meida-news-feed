import { Router } from "express";
import {
  toggleLike,
  getLikesByTarget,
  getLikedPosts,
} from "../controller/like.controller.js";
import { auth, optionalAuth } from "../middleware/Auth.middlerware.js";

const router = Router();

router.route("/toggle").post(auth, toggleLike);
router.route("/posts").get(auth, getLikedPosts);
router.route("/:targetType/:targetId").get(optionalAuth, getLikesByTarget);

export default router;

