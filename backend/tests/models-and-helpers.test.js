import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { Like } from "../src/model/like.model.js";
import { Comment } from "../src/model/comment.model.js";
import { Notification } from "../src/model/notification.model.js";
import { Follow } from "../src/model/follow.model.js";
import { assertValidObjectId, parsePagination } from "../src/utils/validation.js";
import { extractMentions } from "../src/utils/notification.helper.js";
import { ApiError } from "../src/utils/apierror.js";

test("Like model validates allowed targetType values", async () => {
  const validPostLike = new Like({
    userId: new mongoose.Types.ObjectId(),
    targetType: "post",
    targetId: new mongoose.Types.ObjectId(),
  });
  await assert.doesNotReject(() => validPostLike.validate());

  const invalidLike = new Like({
    userId: new mongoose.Types.ObjectId(),
    targetType: "story",
    targetId: new mongoose.Types.ObjectId(),
  });
  await assert.rejects(() => invalidLike.validate(), /targetType/i);
});

test("Comment model enforces required fields and trims content", async () => {
  const validComment = new Comment({
    postId: new mongoose.Types.ObjectId(),
    authorId: new mongoose.Types.ObjectId(),
    content: "  Great post!  ",
  });
  await assert.doesNotReject(() => validComment.validate());
  assert.equal(validComment.content, "Great post!");
  assert.equal(validComment.likeCount, 0);
  assert.equal(validComment.parentCommentId, null);

  const emptyComment = new Comment({
    postId: new mongoose.Types.ObjectId(),
    authorId: new mongoose.Types.ObjectId(),
  });
  await assert.rejects(() => emptyComment.validate(), /content/i);
});

test("Notification model defaults read=false and validates type enum", async () => {
  const notif = new Notification({
    userId: new mongoose.Types.ObjectId(),
    type: "like",
    initiatorId: new mongoose.Types.ObjectId(),
  });
  await assert.doesNotReject(() => notif.validate());
  assert.equal(notif.read, false);
  assert.equal(notif.targetId, null);

  const badNotif = new Notification({
    userId: new mongoose.Types.ObjectId(),
    type: "poke",
    initiatorId: new mongoose.Types.ObjectId(),
  });
  await assert.rejects(() => badNotif.validate(), /type/i);
});

test("Follow model pre-validate hook rejects self-follow", async () => {
  const sameId = new mongoose.Types.ObjectId();
  const selfFollow = new Follow({ followerId: sameId, followeeId: sameId });
  await assert.rejects(() => selfFollow.validate(), /cannot follow themselves/i);

  const validFollow = new Follow({
    followerId: new mongoose.Types.ObjectId(),
    followeeId: new mongoose.Types.ObjectId(),
  });
  await assert.doesNotReject(() => validFollow.validate());
});

test("assertValidObjectId rejects malformed, short, and numeric values", () => {
  const validId = new mongoose.Types.ObjectId().toString();
  assert.doesNotThrow(() => assertValidObjectId(validId, "post ID"));
  assert.doesNotThrow(() =>
    assertValidObjectId(new mongoose.Types.ObjectId(), "post ID")
  );

  for (const bad of ["", null, undefined, "123", 123456, "not-an-objectid"]) {
    assert.throws(
      () => assertValidObjectId(bad, "post ID"),
      (err) => err instanceof ApiError && err.statuscode === 400
    );
  }
});

test("parsePagination normalizes bounds and extractMentions deduplicates handles", () => {
  assert.deepEqual(parsePagination({ page: "-5", limit: "500" }, 20, 100), {
    page: 1,
    limit: 100,
    skip: 0,
  });
  assert.deepEqual(parsePagination({ page: "3", limit: "15" }, 20, 100), {
    page: 3,
    limit: 15,
    skip: 30,
  });

  assert.deepEqual(
    extractMentions("Hello @Alice, cc @bob and @alice! email@example.com"),
    ["alice", "bob"]
  );
});
