import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { Notification } from "../model/notification.model.js";
import { assertValidObjectId, parsePagination } from "../utils/validation.js";

const VALID_NOTIFICATION_TYPES = new Set([
  "follow",
  "like",
  "comment",
  "mention",
]);

const getNotifications = asynchandler(async (req, res) => {
  const userId = req.user._id;
  const { limit, skip } = parsePagination(req.query, 50, 100);
  const filter = { userId };

  if (req.query.unread === "true") {
    filter.read = false;
  }

  if (req.query.type) {
    if (!VALID_NOTIFICATION_TYPES.has(req.query.type)) {
      throw new ApiError(400, "Invalid notification type filter");
    }
    filter.type = req.query.type;
  }

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("initiatorId", "name username avatarUrl")
    .lean();

  return res
    .status(200)
    .json(
      new apiresponse(200, notifications, "Notifications fetched successfully")
    );
});

const getUnreadCount = asynchandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    read: false,
  });

  return res
    .status(200)
    .json(
      new apiresponse(
        200,
        { unreadCount },
        "Unread notification count fetched successfully"
      )
    );
});

const markNotificationAsRead = asynchandler(async (req, res) => {
  const notificationId = req.params.id;
  assertValidObjectId(notificationId, "notification ID");

  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  if (notification.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to modify this notification");
  }

  if (!notification.read) {
    notification.read = true;
    await notification.save();
  }

  await notification.populate("initiatorId", "name username avatarUrl");

  return res
    .status(200)
    .json(
      new apiresponse(200, notification, "Notification marked as read")
    );
});

const markAllNotificationsAsRead = asynchandler(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user._id, read: false },
    { $set: { read: true } }
  );

  return res.status(200).json(
    new apiresponse(
      200,
      { modifiedCount: result?.modifiedCount ?? 0 },
      "All notifications marked as read"
    )
  );
});

const deleteNotification = asynchandler(async (req, res) => {
  const notificationId = req.params.id;
  assertValidObjectId(notificationId, "notification ID");

  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  if (notification.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to delete this notification");
  }

  await notification.deleteOne();

  return res
    .status(200)
    .json(new apiresponse(200, {}, "Notification deleted successfully"));
});

export {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};

