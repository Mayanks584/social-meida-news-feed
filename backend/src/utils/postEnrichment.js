import { Like } from "../model/like.model.js";
import { Bookmark } from "../model/bookmark.model.js";

/**
 * Attaches `isLiked` and `isBookmarked` flags to an array of Post documents
 * for the given userId (or false for guests).
 */
export async function enrichPostsWithUserState(posts, userId) {
  const plainPosts = posts.map((post) =>
    typeof post?.toObject === "function" ? post.toObject() : { ...post }
  );

  if (plainPosts.length === 0) {
    return plainPosts;
  }

  if (!userId) {
    return plainPosts.map((post) => ({
      ...post,
      isLiked: false,
      isBookmarked: false,
    }));
  }

  const postIds = plainPosts.map((post) => post._id);
  const [likedDocs, bookmarkedDocs] = await Promise.all([
    Like.find({
      userId,
      targetType: "post",
      targetId: { $in: postIds },
    })
      .select("targetId")
      .lean(),
    Bookmark.find({
      userId,
      postId: { $in: postIds },
    })
      .select("postId")
      .lean(),
  ]);

  const likedSet = new Set(likedDocs.map((doc) => doc.targetId.toString()));
  const bookmarkedSet = new Set(
    bookmarkedDocs.map((doc) => doc.postId.toString())
  );

  return plainPosts.map((post) => {
    const id = post._id.toString();
    return {
      ...post,
      isLiked: likedSet.has(id),
      isBookmarked: bookmarkedSet.has(id),
    };
  });
}

