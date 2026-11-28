import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { app } from "../src/app.js";
import { User } from "../src/model/user.model.js";
import { Post } from "../src/model/post.model.js";
import { Comment } from "../src/model/comment.model.js";
import { Like } from "../src/model/like.model.js";
import { Follow } from "../src/model/follow.model.js";
import { Notification } from "../src/model/notification.model.js";
import { createInMemoryStore } from "./helpers/mockDb.js";

process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || "test-access-secret";

let server;
let baseUrl;
let db;

let alice;
let bob;
let charlie;
let aliceToken;
let bobToken;
let charlieToken;

function signToken(user) {
  return jwt.sign(
    { _id: user._id.toString(), username: user.username, email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "1h" }
  );
}

async function apiRequest(path, { method = "GET", token = null, body = undefined } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  return { status: res.status, json };
}

before(async () => {
  db = createInMemoryStore();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

after(async () => {
  db.restore();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(async () => {
  db.clear();
  alice = await User.create({
    username: "alice",
    email: "alice@example.com",
    name: "Alice",
  });
  bob = await User.create({
    username: "bob",
    email: "bob@example.com",
    name: "Bob",
  });
  charlie = await User.create({
    username: "charlie",
    email: "charlie@example.com",
    name: "Charlie",
  });

  aliceToken = signToken(alice);
  bobToken = signToken(bob);
  charlieToken = signToken(charlie);
});

test("Auth guards block unauthenticated writes on likes, comments, notifications, and follows", async () => {
  const fakeId = alice._id.toString();

  const likeRes = await apiRequest("/likes/toggle", {
    method: "POST",
    body: { targetId: fakeId, targetType: "post" },
  });
  assert.equal(likeRes.status, 401);

  const commentRes = await apiRequest(`/posts/${fakeId}/comments`, {
    method: "POST",
    body: { content: "hi" },
  });
  assert.equal(commentRes.status, 401);

  const notifRes = await apiRequest("/notifications");
  assert.equal(notifRes.status, 401);

  const followRes = await apiRequest(`/users/${fakeId}/follow`, {
    method: "POST",
  });
  assert.equal(followRes.status, 401);
});

test("Likes: toggle post and comment likes, update counts, and sync notifications", async () => {
  const post = await Post.create({
    authorId: alice._id,
    content: "Hello news world",
  });

  // Bob likes Alice's post
  const likePost = await apiRequest("/likes/toggle", {
    method: "POST",
    token: bobToken,
    body: { targetId: post._id.toString(), targetType: "post" },
  });
  assert.equal(likePost.status, 200);
  assert.equal(likePost.json.success, true);
  assert.equal(likePost.json.data.isLiked, true);
  assert.equal(likePost.json.data.likeCount, 1);

  // Alice receives 1 like notification
  const aliceNotifs = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifs.status, 200);
  assert.equal(Array.isArray(aliceNotifs.json.data), true);
  assert.equal(aliceNotifs.json.data.length, 1);
  assert.equal(aliceNotifs.json.data[0].type, "like");
  assert.equal(aliceNotifs.json.data[0].initiatorId.username, "bob");

  // Alice likes her own post -> increments count but creates NO self-notification
  const selfLike = await apiRequest("/likes/toggle", {
    method: "POST",
    token: aliceToken,
    body: { targetId: post._id.toString(), targetType: "post" },
  });
  assert.equal(selfLike.status, 200);
  assert.equal(selfLike.json.data.likeCount, 2);

  const aliceNotifsAfterSelfLike = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifsAfterSelfLike.json.data.length, 1);

  // Feed reflects isLiked per user
  const bobFeed = await apiRequest("/users/feed", { token: bobToken });
  assert.equal(bobFeed.status, 200);
  assert.equal(bobFeed.json.data.posts[0].isLiked, true);

  const charlieFeed = await apiRequest("/users/feed", { token: charlieToken });
  assert.equal(charlieFeed.json.data.posts[0].isLiked, false);

  // GET likes list and liked posts
  const likesList = await apiRequest(`/likes/post/${post._id}`, { token: bobToken });
  assert.equal(likesList.status, 200);
  assert.equal(likesList.json.data.likeCount, 2);
  assert.equal(likesList.json.data.isLiked, true);
  assert.equal(likesList.json.data.likes.length, 2);

  const bobLikedPosts = await apiRequest("/likes/posts", { token: bobToken });
  assert.equal(bobLikedPosts.status, 200);
  assert.equal(bobLikedPosts.json.data.posts.length, 1);

  // Bob unlikes Alice's post -> count decrements and like notification is removed
  const unlikePost = await apiRequest("/likes/toggle", {
    method: "POST",
    token: bobToken,
    body: { targetId: post._id.toString(), targetType: "post" },
  });
  assert.equal(unlikePost.status, 200);
  assert.equal(unlikePost.json.data.isLiked, false);
  assert.equal(unlikePost.json.data.likeCount, 1);

  const aliceNotifsAfterUnlike = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifsAfterUnlike.json.data.length, 0);

  // Comment like toggle
  const comment = await Comment.create({
    postId: post._id,
    authorId: alice._id,
    content: "Nice discussion",
  });
  const likeComment = await apiRequest("/likes/toggle", {
    method: "POST",
    token: charlieToken,
    body: { targetId: comment._id.toString(), targetType: "comment" },
  });
  assert.equal(likeComment.status, 200);
  assert.equal(likeComment.json.data.isLiked, true);
  assert.equal(likeComment.json.data.likeCount, 1);

  // Invalid targetType and unknown targetId checks
  const badType = await apiRequest("/likes/toggle", {
    method: "POST",
    token: bobToken,
    body: { targetId: post._id.toString(), targetType: "video" },
  });
  assert.equal(badType.status, 400);

  const missingPostId = "64b000000000000000000001";
  const missingTarget = await apiRequest("/likes/toggle", {
    method: "POST",
    token: bobToken,
    body: { targetId: missingPostId, targetType: "post" },
  });
  assert.equal(missingTarget.status, 404);
});

test("Comments: create, reply, mention notifications, fetch with isLiked, edit, and cascade delete", async () => {
  const post = await Post.create({
    authorId: alice._id,
    content: "Breaking story",
  });
  const otherPost = await Post.create({
    authorId: alice._id,
    content: "Unrelated post",
  });

  // Bob comments on Alice's post
  const createRes = await apiRequest(`/posts/${post._id}/comments`, {
    method: "POST",
    token: bobToken,
    body: { content: "Great writeup!" },
  });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.json.data.content, "Great writeup!");
  assert.equal(createRes.json.data.authorId.username, "bob");
  assert.equal(createRes.json.data.isLiked, false);

  const rootCommentId = createRes.json.data._id;

  // Charlie replies to Bob's comment and mentions @alice (should NOT double-notify Alice)
  const replyRes = await apiRequest(`/posts/${post._id}/comments`, {
    method: "POST",
    token: charlieToken,
    body: {
      content: "Agreed with @alice and this thread",
      parentCommentId: rootCommentId,
    },
  });
  assert.equal(replyRes.status, 201);
  assert.equal(replyRes.json.data.parentCommentId, rootCommentId);

  const updatedPost = await Post.findById(post._id);
  assert.equal(updatedPost.commentCount, 2);

  // Alice got 1 comment notification from Bob + 1 comment notification from Charlie (not duplicated by mention)
  const aliceNotifs = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifs.json.data.length, 2);

  // Bob got 1 comment notification from Charlie's reply
  const bobNotifs = await apiRequest("/notifications", { token: bobToken });
  assert.equal(bobNotifs.json.data.length, 1);
  assert.equal(bobNotifs.json.data[0].type, "comment");
  assert.equal(bobNotifs.json.data[0].initiatorId.username, "charlie");

  // Reject cross-post parentCommentId
  const crossPostReply = await apiRequest(`/posts/${otherPost._id}/comments`, {
    method: "POST",
    token: charlieToken,
    body: { content: "Wrong post", parentCommentId: rootCommentId },
  });
  assert.equal(crossPostReply.status, 400);

  // Like root comment as Charlie, then fetch comments array as Charlie
  await apiRequest("/likes/toggle", {
    method: "POST",
    token: charlieToken,
    body: { targetId: rootCommentId, targetType: "comment" },
  });

  const listRes = await apiRequest(`/posts/${post._id}/comments`, { token: charlieToken });
  assert.equal(listRes.status, 200);
  assert.equal(Array.isArray(listRes.json.data), true);
  assert.equal(listRes.json.data.length, 2);
  const rootInList = listRes.json.data.find((c) => c._id === rootCommentId);
  assert.equal(rootInList.isLiked, true);

  // Non-author cannot edit Bob's comment
  const badEdit = await apiRequest(`/comments/${rootCommentId}`, {
    method: "PATCH",
    token: charlieToken,
    body: { content: "Hacked" },
  });
  assert.equal(badEdit.status, 403);

  // Author edits comment
  const goodEdit = await apiRequest(`/comments/${rootCommentId}`, {
    method: "PATCH",
    token: bobToken,
    body: { content: "Edited writeup!" },
  });
  assert.equal(goodEdit.status, 200);
  assert.equal(goodEdit.json.data.content, "Edited writeup!");

  // Unrelated user cannot delete; post author (Alice) CAN delete Bob's comment + cascade child reply
  const badDelete = await apiRequest(`/comments/${rootCommentId}`, {
    method: "DELETE",
    token: charlieToken,
  });
  assert.equal(badDelete.status, 403);

  const deleteRes = await apiRequest(`/comments/${rootCommentId}`, {
    method: "DELETE",
    token: aliceToken,
  });
  assert.equal(deleteRes.status, 200);
  assert.equal(deleteRes.json.data.deletedCount, 2);

  const postAfterDelete = await Post.findById(post._id);
  assert.equal(postAfterDelete.commentCount, 0);
  const remainingLikes = await Like.countDocuments({ targetType: "comment" });
  assert.equal(remainingLikes, 0);
});

test("Notifications: list, filter unread/type, mark one read, mark all read, and delete with ownership check", async () => {
  const n1 = await Notification.create({
    userId: alice._id,
    type: "follow",
    initiatorId: bob._id,
  });
  const n2 = await Notification.create({
    userId: alice._id,
    type: "mention",
    initiatorId: charlie._id,
  });
  const bobNotif = await Notification.create({
    userId: bob._id,
    type: "like",
    initiatorId: alice._id,
  });

  const unreadBefore = await apiRequest("/notifications/unread-count", { token: aliceToken });
  assert.equal(unreadBefore.status, 200);
  assert.equal(unreadBefore.json.data.unreadCount, 2);

  // Filter by type
  const mentionsOnly = await apiRequest("/notifications?type=mention", { token: aliceToken });
  assert.equal(mentionsOnly.status, 200);
  assert.equal(mentionsOnly.json.data.length, 1);
  assert.equal(mentionsOnly.json.data[0]._id, n2._id.toString());

  // Bob cannot mark Alice's notification read
  const forbiddenRead = await apiRequest(`/notifications/${n1._id}/read`, {
    method: "PATCH",
    token: bobToken,
  });
  assert.equal(forbiddenRead.status, 403);

  // Alice marks n1 read
  const markOne = await apiRequest(`/notifications/${n1._id}/read`, {
    method: "PATCH",
    token: aliceToken,
  });
  assert.equal(markOne.status, 200);
  assert.equal(markOne.json.data.read, true);

  const unreadAfterOne = await apiRequest("/notifications?unread=true", { token: aliceToken });
  assert.equal(unreadAfterOne.json.data.length, 1);
  assert.equal(unreadAfterOne.json.data[0]._id, n2._id.toString());

  // Alice marks all remaining read; Bob's unread remains untouched
  const markAll = await apiRequest("/notifications/read-all", {
    method: "PATCH",
    token: aliceToken,
  });
  assert.equal(markAll.status, 200);
  assert.equal(markAll.json.data.modifiedCount, 1);

  const aliceUnreadFinal = await apiRequest("/notifications/unread-count", { token: aliceToken });
  assert.equal(aliceUnreadFinal.json.data.unreadCount, 0);

  const bobUnreadFinal = await apiRequest("/notifications/unread-count", { token: bobToken });
  assert.equal(bobUnreadFinal.json.data.unreadCount, 1);

  // Delete notification ownership check & success
  const badDel = await apiRequest(`/notifications/${bobNotif._id}`, {
    method: "DELETE",
    token: aliceToken,
  });
  assert.equal(badDel.status, 403);

  const goodDel = await apiRequest(`/notifications/${n1._id}`, {
    method: "DELETE",
    token: aliceToken,
  });
  assert.equal(goodDel.status, 200);
});

test("Following: toggle follow/unfollow, counts, profile state, following feed, followers/following lists, and suggested users", async () => {
  const alicePost = await Post.create({ authorId: alice._id, content: "Alice post" });
  await Post.create({ authorId: charlie._id, content: "Charlie post" });

  // Self-follow rejected
  const selfFollow = await apiRequest(`/users/${alice._id}/follow`, {
    method: "POST",
    token: aliceToken,
  });
  assert.equal(selfFollow.status, 400);

  // Unknown target rejected
  const missingFollow = await apiRequest("/users/64b000000000000000000099/follow", {
    method: "POST",
    token: bobToken,
  });
  assert.equal(missingFollow.status, 404);

  // Bob follows Alice
  const followRes = await apiRequest(`/users/${alice._id}/follow`, {
    method: "POST",
    token: bobToken,
  });
  assert.equal(followRes.status, 200);
  assert.equal(followRes.json.data.isFollowing, true);
  assert.equal(followRes.json.data.followersCount, 1);
  assert.equal(followRes.json.data.followingCount, 1);

  // Alice receives follow notification
  const aliceNotifs = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifs.json.data.length, 1);
  assert.equal(aliceNotifs.json.data[0].type, "follow");

  // Profile shows isFollowing=true to Bob and false to guest
  const profileAsBob = await apiRequest(`/users/profile/${alice._id}`, { token: bobToken });
  assert.equal(profileAsBob.status, 200);
  assert.equal(profileAsBob.json.data.isFollowing, true);
  assert.equal(profileAsBob.json.data.posts.length, 1);

  const profileAsGuest = await apiRequest(`/users/profile/${alice._id}`);
  assert.equal(profileAsGuest.status, 200);
  assert.equal(profileAsGuest.json.data.isFollowing, false);

  // Following feed for Bob returns only Alice's post
  const followingFeed = await apiRequest("/users/feed?type=following&limit=10", { token: bobToken });
  assert.equal(followingFeed.status, 200);
  assert.equal(followingFeed.json.data.posts.length, 1);
  assert.equal(followingFeed.json.data.posts[0]._id, alicePost._id.toString());

  // Following feed for guest returns empty cleanly
  const guestFollowingFeed = await apiRequest("/users/feed?type=following");
  assert.equal(guestFollowingFeed.status, 200);
  assert.equal(guestFollowingFeed.json.data.posts.length, 0);

  // Followers & Following lists
  const aliceFollowers = await apiRequest(`/users/${alice._id}/followers`, { token: charlieToken });
  assert.equal(aliceFollowers.status, 200);
  assert.equal(aliceFollowers.json.data.followers.length, 1);
  assert.equal(aliceFollowers.json.data.followers[0].username, "bob");
  assert.equal(aliceFollowers.json.data.followers[0].isFollowing, false);

  const bobFollowing = await apiRequest(`/users/${bob._id}/following`, { token: bobToken });
  assert.equal(bobFollowing.status, 200);
  assert.equal(bobFollowing.json.data.following.length, 1);
  assert.equal(bobFollowing.json.data.following[0].username, "alice");
  assert.equal(bobFollowing.json.data.following[0].isFollowing, true);

  // Suggested users for Bob excludes Bob and Alice (already followed) -> only Charlie remains
  const suggestedForBob = await apiRequest("/users/suggested", { token: bobToken });
  assert.equal(suggestedForBob.status, 200);
  assert.equal(suggestedForBob.json.data.length, 1);
  assert.equal(suggestedForBob.json.data[0].username, "charlie");

  // Bob unfollows Alice -> counts reset, notification cleaned up
  const unfollowRes = await apiRequest(`/users/${alice._id}/follow`, {
    method: "POST",
    token: bobToken,
  });
  assert.equal(unfollowRes.status, 200);
  assert.equal(unfollowRes.json.data.isFollowing, false);
  assert.equal(unfollowRes.json.data.followersCount, 0);
  assert.equal(unfollowRes.json.data.followingCount, 0);

  const aliceNotifsAfterUnfollow = await apiRequest("/notifications", { token: aliceToken });
  assert.equal(aliceNotifsAfterUnfollow.json.data.length, 0);
});

test("Feed cursor pagination, single post lookup, comment route aliases, and post delete cascade cleanup", async () => {
  const p1 = await Post.create({ authorId: alice._id, content: "Post 1" });
  const p2 = await Post.create({ authorId: alice._id, content: "Post 2" });
  const p3 = await Post.create({ authorId: bob._id, content: "Post 3" });

  // Cursor pagination on /posts/feed
  const page1 = await apiRequest("/posts/feed?limit=2", { token: aliceToken });
  assert.equal(page1.status, 200);
  assert.equal(page1.json.data.posts.length, 2);
  assert.equal(page1.json.data.hasMore, true);
  assert.ok(page1.json.data.nextCursor);

  const page2 = await apiRequest(
    `/posts/feed?limit=2&cursor=${page1.json.data.nextCursor}`,
    { token: aliceToken }
  );
  assert.equal(page2.status, 200);
  assert.equal(page2.json.data.posts.length, 1);
  assert.equal(page2.json.data.hasMore, false);

  // Single post detail routes (/posts/:id and /users/posts/:id)
  const detailA = await apiRequest(`/posts/${p2._id}`, { token: bobToken });
  assert.equal(detailA.status, 200);
  assert.equal(detailA.json.data._id, p2._id.toString());

  const detailB = await apiRequest(`/users/posts/${p1._id}`);
  assert.equal(detailB.status, 200);
  assert.equal(detailB.json.data._id, p1._id.toString());

  // Comment alias under /users/posts/:postId/comments + post like + comment like
  await apiRequest("/likes/toggle", {
    method: "POST",
    token: bobToken,
    body: { targetId: p1._id.toString(), targetType: "post" },
  });
  const commentOnP1 = await apiRequest(`/users/posts/${p1._id}/comments`, {
    method: "POST",
    token: bobToken,
    body: { content: "Alias route comment" },
  });
  assert.equal(commentOnP1.status, 201);
  await apiRequest("/likes/toggle", {
    method: "POST",
    token: charlieToken,
    body: { targetId: commentOnP1.json.data._id, targetType: "comment" },
  });

  // Delete p1 -> cascades to comments, post likes, comment likes, and notifications
  const delPost = await apiRequest(`/posts/${p1._id}`, {
    method: "DELETE",
    token: aliceToken,
  });
  assert.equal(delPost.status, 200);
  assert.equal(await Comment.countDocuments({ postId: p1._id }), 0);
  assert.equal(await Like.countDocuments({}), 0);
  assert.equal(await Notification.countDocuments({ targetId: p1._id }), 0);

  // Invalid ObjectId parameters return 400 cleanly
  const badIds = [
    await apiRequest("/posts/not-an-id"),
    await apiRequest("/users/profile/123"),
    await apiRequest("/posts/bad/comments"),
    await apiRequest("/notifications/bad/read", { method: "PATCH", token: aliceToken }),
    await apiRequest("/users/bad/follow", { method: "POST", token: aliceToken }),
  ];
  for (const res of badIds) {
    assert.equal(res.status, 400);
    assert.equal(res.json.success, false);
  }
  assert.ok(p3._id);
});

test("Settings: current-user, profile update (name/username/bio validation + uniqueness), and password change", async () => {
  await User.findByIdAndUpdate(alice._id, { $set: { password: "OldPassword@1" } });

  // GET /users/current-user
  const currentRes = await apiRequest("/users/current-user", { token: aliceToken });
  assert.equal(currentRes.status, 200);
  assert.equal(currentRes.json.data.user.username, "alice");
  assert.equal(currentRes.json.data.user.password, undefined);

  // Reject taken username
  const dupUsername = await apiRequest("/users/profile", {
    method: "PATCH",
    token: aliceToken,
    body: { username: "bob" },
  });
  assert.equal(dupUsername.status, 409);

  // Reject bio > 160 chars
  const longBio = await apiRequest("/users/profile", {
    method: "PATCH",
    token: aliceToken,
    body: { bio: "x".repeat(161) },
  });
  assert.equal(longBio.status, 400);

  // Valid profile update
  const updatedProfile = await apiRequest("/users/profile", {
    method: "PATCH",
    token: aliceToken,
    body: {
      name: "Alice Updated",
      username: "alice_dev",
      bio: "Reporter & editor",
    },
  });
  assert.equal(updatedProfile.status, 200);
  assert.equal(updatedProfile.json.data.user.name, "Alice Updated");
  assert.equal(updatedProfile.json.data.user.username, "alice_dev");
  assert.equal(updatedProfile.json.data.user.bio, "Reporter & editor");

  // Reject wrong current password
  const wrongOldPass = await apiRequest("/users/changepassword", {
    method: "POST",
    token: aliceToken,
    body: { oldpassword: "WrongPassword@1", newpassword: "NewPassword@2" },
  });
  assert.equal(wrongOldPass.status, 400);

  // Reject weak new password
  const weakNewPass = await apiRequest("/users/changepassword", {
    method: "POST",
    token: aliceToken,
    body: { oldpassword: "OldPassword@1", newpassword: "simple" },
  });
  assert.equal(weakNewPass.status, 400);

  // Valid password change
  const changedPass = await apiRequest("/users/changepassword", {
    method: "POST",
    token: aliceToken,
    body: { oldpassword: "OldPassword@1", newpassword: "NewPassword@2" },
  });
  assert.equal(changedPass.status, 200);

  const refreshedAlice = await User.findById(alice._id);
  assert.equal(refreshedAlice.password, "NewPassword@2");
});
