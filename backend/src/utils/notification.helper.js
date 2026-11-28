import { Notification } from "../model/notification.model.js";
import { User } from "../model/user.model.js";

/**
 * Creates a notification if recipient and initiator are valid and distinct.
 */
export async function createNotification({
  userId,
  type,
  initiatorId,
  targetId = null,
}) {
  if (!userId || !initiatorId) {
    return null;
  }
  if (userId.toString() === initiatorId.toString()) {
    return null;
  }

  return await Notification.create({
    userId,
    type,
    initiatorId,
    targetId,
  });
}

/**
 * Extracts unique lowercase @username mentions from text content.
 */
export function extractMentions(text) {
  if (typeof text !== "string" || !text.includes("@")) {
    return [];
  }
  const matches = text.matchAll(/(?:^|\s)@([a-zA-Z0-9_]+)/g);
  const usernames = new Set();
  for (const match of matches) {
    if (match[1]) {
      usernames.add(match[1].toLowerCase());
    }
  }
  return [...usernames];
}

/**
 * Creates mention notifications for valid @username handles in text,
 * excluding the actor and any users already notified for the same event.
 */
export async function notifyMentionedUsers({
  text,
  initiatorId,
  targetId = null,
  excludeUserIds = [],
}) {
  const usernames = extractMentions(text);
  if (usernames.length === 0 || !initiatorId) {
    return [];
  }

  const excluded = new Set(
    [initiatorId, ...excludeUserIds]
      .filter(Boolean)
      .map((id) => id.toString())
  );

  const mentionedUsers = await User.find({
    username: { $in: usernames },
  })
    .select("_id")
    .lean();

  const recipients = mentionedUsers.filter(
    (u) => !excluded.has(u._id.toString())
  );
  if (recipients.length === 0) {
    return [];
  }

  const docs = recipients.map((recipient) => ({
    userId: recipient._id,
    type: "mention",
    initiatorId,
    targetId,
  }));

  return await Notification.insertMany(docs);
}

