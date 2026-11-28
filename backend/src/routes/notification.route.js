import { Router } from "express";
import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../controller/notification.controller.js";
import { auth } from "../middleware/Auth.middlerware.js";

const router = Router();

router.use(auth);

router.route("/").get(getNotifications);
router.route("/unread-count").get(getUnreadCount);
router.route("/read-all").patch(markAllNotificationsAsRead);
router.route("/:id/read").patch(markNotificationAsRead);
router.route("/:id").delete(deleteNotification);

export default router;

