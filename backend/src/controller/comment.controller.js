import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { Comment } from "../model/comment.model.js";
import { Post } from "../model/post.model.js";
import { Like } from "../model/like.model.js";
import { assertValidObjectId, parsePagination } from "../utils/validation.js";
import { decrementCounter } from "../utils/counters.js";
import {
  createNotification,
  notifyMentionedUsers,
} from "../utils/notification.helper.js";

function resolvePostId(req) {
  return req.params.postId || req.params.id;
}

async function enrichCommentsWithLikes(comments, userId) {
  const plainComments = comments.map((comment) =>
    typeof comment?.toObject === "function" ? comment.toObject() : { ...comment }
  );

  if (plainComments.length === 0) {
    return plainComments;
  }

  if (!userId) {
    return plainComments.map((comment) => ({
      ...comment,
      isLiked: false,
    }));
  }

  const commentIds = plainComments.map((comment) => comment._id);
  const likedDocs = await Like.find({
    userId,
    targetType: "comment",
    targetId: { $in: commentIds },
  })
    .select("targetId")
    .lean();

  const likedSet = new Set(likedDocs.map((doc) => doc.targetId.toString()));

  return plainComments.map((comment) => ({
    ...comment,
    isLiked: likedSet.has(comment._id.toString()),
  }));
}

async function collectDescendantCommentIds(rootId) {
  const allIds = [rootId];
  let frontier = [rootId];

  while (frontier.length > 0) {
    const children = await Comment.find({
      parentCommentId: { $in: frontier },
    })
      .select("_id")
      .lean();

    if (children.length === 0) {
      break;
    }

    frontier = children.map((child) => child._id);
    allIds.push(...frontier);
  }

  return allIds;
}

const addComment = asynchandler(async (req, res) => {
  const postId = resolvePostId(req);
  assertValidObjectId(postId, "post ID");

  const { content, parentCommentId = null } = req.body || {};
  const trimmedContent = typeof content === "string" ? content.trim() : "";

  if (!trimmedContent) {
    throw new ApiError(400, "Comment content is required");
  }

  const post = await Post.findById(postId);
  if (!post) {
    throw new ApiError(404, "Post not found");
  }

  let parentComment = null;
  if (parentCommentId) {
    assertValidObjectId(parentCommentId, "parent comment ID");
    parentComment = await Comment.findById(parentCommentId);
    if (!parentComment) {
      throw new ApiError(404, "Parent comment not found");
    }
    if (parentComment.postId.toString() !== postId.toString()) {
      throw new ApiError(400, "Parent comment does not belong to this post");
    }
  }

  const comment = await Comment.create({
    postId,
    authorId: req.user._id,
    content: trimmedContent,
    parentCommentId: parentCommentId || null,
  });

  await Post.findByIdAndUpdate(postId, { $inc: { commentCount: 1 } });

  await comment.populate("authorId", "name username avatarUrl");

  const notifiedUserIds = [];
  if (
    parentComment &&
    parentComment.authorId.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      userId: parentComment.authorId,
      type: "comment",
      initiatorId: req.user._id,
      targetId: post._id,
    });
    notifiedUserIds.push(parentComment.authorId);
  }

  const postAuthorAlreadyNotified = notifiedUserIds.some(
    (id) => id.toString() === post.authorId.toString()
  );
  if (!postAuthorAlreadyNotified) {
    await createNotification({
      userId: post.authorId,
      type: "comment",
      initiatorId: req.user._id,
      targetId: post._id,
    });
    notifiedUserIds.push(post.authorId);
  }

  await notifyMentionedUsers({
    text: trimmedContent,
    initiatorId: req.user._id,
    targetId: post._id,
    excludeUserIds: notifiedUserIds,
  });

  const commentData = {
    ...(typeof comment.toObject === "function" ? comment.toObject() : comment),
    isLiked: false,
  };

  return res
    .status(201)
    .json(new apiresponse(201, commentData, "Comment added successfully"));
});

const getCommentsByPost = asynchandler(async (req, res) => {
  const postId = resolvePostId(req);
  assertValidObjectId(postId, "post ID");

  const postExists = await Post.exists({ _id: postId });
  if (!postExists) {
    throw new ApiError(404, "Post not found");
  }

  const { limit, skip } = parsePagination(req.query, 20, 100);
  const filter = { postId };

  if (req.query.parentCommentId === "null") {
    filter.parentCommentId = null;
  } else if (req.query.parentCommentId) {
    assertValidObjectId(req.query.parentCommentId, "parent comment ID");
    filter.parentCommentId = req.query.parentCommentId;
  }

  const comments = await Comment.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("authorId", "name username avatarUrl")
    .lean();

  const enrichedComments = await enrichCommentsWithLikes(
    comments,
    req.user?._id
  );

  return res
    .status(200)
    .json(
      new apiresponse(200, enrichedComments, "Comments fetched successfully")
    );
});

const updateComment = asynchandler(async (req, res) => {
  const { commentId, postId } = req.params;
  assertValidObjectId(commentId, "comment ID");
  if (postId) {
    assertValidObjectId(postId, "post ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (postId && comment.postId.toString() !== postId.toString()) {
    throw new ApiError(404, "Comment not found on this post");
  }

  if (comment.authorId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to edit this comment");
  }

  const trimmedContent =
    typeof req.body?.content === "string" ? req.body.content.trim() : "";
  if (!trimmedContent) {
    throw new ApiError(400, "Comment content is required");
  }

  comment.content = trimmedContent;
  await comment.save();
  await comment.populate("authorId", "name username avatarUrl");

  const [enriched] = await enrichCommentsWithLikes([comment], req.user._id);

  return res
    .status(200)
    .json(new apiresponse(200, enriched, "Comment updated successfully"));
});

const deleteComment = asynchandler(async (req, res) => {
  const { commentId, postId } = req.params;
  assertValidObjectId(commentId, "comment ID");
  if (postId) {
    assertValidObjectId(postId, "post ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (postId && comment.postId.toString() !== postId.toString()) {
    throw new ApiError(404, "Comment not found on this post");
  }

  const post = await Post.findById(comment.postId);
  const isCommentAuthor = comment.authorId.toString() === req.user._id.toString();
  const isPostAuthor = post?.authorId?.toString() === req.user._id.toString();

  if (!isCommentAuthor && !isPostAuthor) {
    throw new ApiError(403, "You are not allowed to delete this comment");
  }

  const idsToDelete = await collectDescendantCommentIds(comment._id);
  const deleteResult = await Comment.deleteMany({ _id: { $in: idsToDelete } });
  const deletedCount = deleteResult?.deletedCount ?? idsToDelete.length;

  await Like.deleteMany({
    targetType: "comment",
    targetId: { $in: idsToDelete },
  });

  if (post && deletedCount > 0) {
    await decrementCounter(Post, post._id, "commentCount", deletedCount);
  }

  return res.status(200).json(
    new apiresponse(
      200,
      { deletedCount, deletedIds: idsToDelete },
      "Comment deleted successfully"
    )
  );
});

export { addComment, getCommentsByPost, updateComment, deleteComment };

