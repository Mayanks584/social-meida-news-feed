import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { Like } from "../model/like.model.js";
import { Post } from "../model/post.model.js";
import { Comment } from "../model/comment.model.js";
import { Notification } from "../model/notification.model.js";
import { assertValidObjectId, parsePagination } from "../utils/validation.js";
import { decrementCounter } from "../utils/counters.js";
import { createNotification } from "../utils/notification.helper.js";
import { enrichPostsWithUserState } from "../utils/postEnrichment.js";

const TARGET_MODELS = {
  post: Post,
  comment: Comment,
};

function resolveTargetModel(targetType) {
  const Model = TARGET_MODELS[targetType];
  if (!Model) {
    throw new ApiError(400, "targetType must be either 'post' or 'comment'");
  }
  return Model;
}

const toggleLike = asynchandler(async (req, res) => {
  const { targetId, targetType = "post" } = req.body || {};
  const userId = req.user?._id;

  assertValidObjectId(targetId, "target ID");
  const TargetModel = resolveTargetModel(targetType);

  const target = await TargetModel.findById(targetId);
  if (!target) {
    throw new ApiError(404, `${targetType === "post" ? "Post" : "Comment"} not found`);
  }

  const deletedLike = await Like.findOneAndDelete({
    userId,
    targetId,
    targetType,
  });

  if (deletedLike) {
    const updatedTarget = await decrementCounter(TargetModel, targetId, "likeCount", 1);

    await Notification.deleteMany({
      userId: target.authorId,
      type: "like",
      initiatorId: userId,
      targetId: target._id,
    });

    return res.status(200).json(
      new apiresponse(
        200,
        {
          isLiked: false,
          likeCount: updatedTarget?.likeCount ?? 0,
          targetId,
          targetType,
        },
        "Unliked successfully"
      )
    );
  }

  try {
    await Like.create({
      userId,
      targetId,
      targetType,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(200).json(
        new apiresponse(
          200,
          {
            isLiked: true,
            likeCount: target.likeCount ?? 0,
            targetId,
            targetType,
          },
          "Liked successfully"
        )
      );
    }
    throw err;
  }

  const updatedTarget = await TargetModel.findByIdAndUpdate(
    targetId,
    { $inc: { likeCount: 1 } },
    { returnDocument: "after" }
  );

  await createNotification({
    userId: target.authorId,
    type: "like",
    initiatorId: userId,
    targetId: target._id,
  });

  return res.status(200).json(
    new apiresponse(
      200,
      {
        isLiked: true,
        likeCount: updatedTarget?.likeCount ?? (target.likeCount ?? 0) + 1,
        targetId,
        targetType,
      },
      "Liked successfully"
    )
  );
});

const getLikesByTarget = asynchandler(async (req, res) => {
  const { targetType, targetId } = req.params;
  assertValidObjectId(targetId, "target ID");
  const TargetModel = resolveTargetModel(targetType);

  const target = await TargetModel.findById(targetId).select("_id likeCount").lean();
  if (!target) {
    throw new ApiError(404, `${targetType === "post" ? "Post" : "Comment"} not found`);
  }

  const { page, limit, skip } = parsePagination(req.query, 20, 100);

  const [likes, totalCount, existingUserLike] = await Promise.all([
    Like.find({ targetType, targetId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "name username avatarUrl bio")
      .lean(),
    Like.countDocuments({ targetType, targetId }),
    req.user?._id
      ? Like.exists({ userId: req.user._id, targetType, targetId })
      : Promise.resolve(null),
  ]);

  return res.status(200).json(
    new apiresponse(
      200,
      {
        targetId,
        targetType,
        likeCount: target.likeCount ?? totalCount,
        isLiked: Boolean(existingUserLike),
        likes,
        pagination: {
          page,
          limit,
          totalCount,
          hasMore: skip + likes.length < totalCount,
        },
      },
      "Likes fetched successfully"
    )
  );
});

const getLikedPosts = asynchandler(async (req, res) => {
  const userId = req.user._id;
  const { page, limit, skip } = parsePagination(req.query, 20, 100);

  const [likeDocs, totalCount] = await Promise.all([
    Like.find({ userId, targetType: "post" })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Like.countDocuments({ userId, targetType: "post" }),
  ]);

  const postIds = likeDocs.map((doc) => doc.targetId);
  const posts =
    postIds.length > 0
      ? await Post.find({ _id: { $in: postIds } })
          .populate("authorId", "name username avatarUrl")
          .lean()
      : [];

  const postMap = new Map(posts.map((post) => [post._id.toString(), post]));
  const orderedPosts = postIds
    .map((id) => postMap.get(id.toString()))
    .filter(Boolean);

  const enrichedPosts = await enrichPostsWithUserState(orderedPosts, userId);

  return res.status(200).json(
    new apiresponse(
      200,
      {
        posts: enrichedPosts,
        pagination: {
          page,
          limit,
          totalCount,
          hasMore: skip + likeDocs.length < totalCount,
        },
      },
      "Liked posts fetched successfully"
    )
  );
});

export { toggleLike, getLikesByTarget, getLikedPosts };

