import { ApiError } from "../utils/apierror.js";
import { apiresponse } from "../utils/apiresponse.js";
import { asynchandler } from "../utils/asynchandler.js";
import { Follow } from "../model/follow.model.js";
import { User } from "../model/user.model.js";
import { Notification } from "../model/notification.model.js";
import { assertValidObjectId, parsePagination } from "../utils/validation.js";
import { decrementCounter } from "../utils/counters.js";
import { createNotification } from "../utils/notification.helper.js";

const CONNECTION_CONFIG = {
  followers: {
    filterField: "followeeId",
    populateField: "followerId",
    responseKey: "followers",
    message: "Followers fetched successfully",
  },
  following: {
    filterField: "followerId",
    populateField: "followeeId",
    responseKey: "following",
    message: "Following users fetched successfully",
  },
};

const toggleFollow = asynchandler(async (req, res) => {
  const followeeId = req.params.id;
  const followerId = req.user._id;

  assertValidObjectId(followeeId, "user ID");

  if (followerId.toString() === followeeId.toString()) {
    throw new ApiError(400, "Users cannot follow themselves");
  }

  const followee = await User.findById(followeeId).select("_id followersCount");
  if (!followee) {
    throw new ApiError(404, "User not found");
  }

  const existingFollow = await Follow.findOneAndDelete({
    followerId,
    followeeId,
  });

  if (existingFollow) {
    const [updatedFollowee, updatedFollower] = await Promise.all([
      decrementCounter(User, followeeId, "followersCount", 1),
      decrementCounter(User, followerId, "followingCount", 1),
    ]);

    await Notification.deleteMany({
      userId: followeeId,
      type: "follow",
      initiatorId: followerId,
    });

    return res.status(200).json(
      new apiresponse(
        200,
        {
          isFollowing: false,
          followersCount: updatedFollowee?.followersCount ?? 0,
          followingCount: updatedFollower?.followingCount ?? 0,
        },
        "Unfollowed user successfully"
      )
    );
  }

  try {
    await Follow.create({ followerId, followeeId });
  } catch (err) {
    if (err?.code === 11000) {
      const currentFollower = await User.findById(followerId)
        .select("followingCount")
        .lean();
      return res.status(200).json(
        new apiresponse(
          200,
          {
            isFollowing: true,
            followersCount: followee.followersCount ?? 0,
            followingCount: currentFollower?.followingCount ?? 0,
          },
          "Followed user successfully"
        )
      );
    }
    throw err;
  }

  const [updatedFollowee, updatedFollower] = await Promise.all([
    User.findByIdAndUpdate(
      followeeId,
      { $inc: { followersCount: 1 } },
      { returnDocument: "after" }
    ),
    User.findByIdAndUpdate(
      followerId,
      { $inc: { followingCount: 1 } },
      { returnDocument: "after" }
    ),
  ]);

  await createNotification({
    userId: followeeId,
    type: "follow",
    initiatorId: followerId,
    targetId: followerId,
  });

  return res.status(200).json(
    new apiresponse(
      200,
      {
        isFollowing: true,
        followersCount:
          updatedFollowee?.followersCount ?? (followee.followersCount ?? 0) + 1,
        followingCount: updatedFollower?.followingCount ?? 1,
      },
      "Followed user successfully"
    )
  );
});

async function listFollowConnections(req, res, mode) {
  const userId = req.params.id;
  assertValidObjectId(userId, "user ID");

  const userExists = await User.exists({ _id: userId });
  if (!userExists) {
    throw new ApiError(404, "User not found");
  }

  const { filterField, populateField, responseKey, message } =
    CONNECTION_CONFIG[mode];
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const query = { [filterField]: userId };

  const [connections, totalCount] = await Promise.all([
    Follow.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(
        populateField,
        "name username avatarUrl bio followersCount followingCount"
      )
      .lean(),
    Follow.countDocuments(query),
  ]);

  const users = connections.map((item) => item[populateField]).filter(Boolean);

  let followingSet = new Set();
  if (req.user?._id && users.length > 0) {
    const userIds = users.map((u) => u._id);
    const activeFollows = await Follow.find({
      followerId: req.user._id,
      followeeId: { $in: userIds },
    })
      .select("followeeId")
      .lean();
    followingSet = new Set(activeFollows.map((f) => f.followeeId.toString()));
  }

  const enrichedUsers = users.map((u) => ({
    ...u,
    isFollowing: followingSet.has(u._id.toString()),
  }));

  return res.status(200).json(
    new apiresponse(
      200,
      {
        [responseKey]: enrichedUsers,
        pagination: {
          page,
          limit,
          totalCount,
          hasMore: skip + connections.length < totalCount,
        },
      },
      message
    )
  );
}

const getFollowers = asynchandler(async (req, res) => {
  return await listFollowConnections(req, res, "followers");
});

const getFollowing = asynchandler(async (req, res) => {
  return await listFollowConnections(req, res, "following");
});

const getSuggestedUsers = asynchandler(async (req, res) => {
  const { limit } = parsePagination(req.query, 5, 20);
  const filter = {};

  if (req.user?._id) {
    const followingIds = await Follow.find({
      followerId: req.user._id,
    }).distinct("followeeId");
    filter._id = { $nin: [req.user._id, ...followingIds] };
  }

  const users = await User.find(filter)
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(limit)
    .select("name username avatarUrl bio followersCount followingCount")
    .lean();

  const suggestions = users.map((user) => ({
    ...user,
    isFollowing: false,
  }));

  return res
    .status(200)
    .json(
      new apiresponse(
        200,
        suggestions,
        "Suggested users fetched successfully"
      )
    );
});

export { toggleFollow, getFollowers, getFollowing, getSuggestedUsers };

