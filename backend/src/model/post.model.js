import mongoose, { Schema } from "mongoose";

const postSchema = new Schema(
  {
    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
      trim: true,
      maxlength: [280, "Post content cannot exceed 280 characters"],
    },
    media: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: "A post can have at most 4 media items",
      },
    },
    tags: {
      type: [String],
      default: [],
    },
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Frontend allows text-only, media-only, or text+media posts — reject only when both are empty
postSchema.pre("validate", function () {
  const hasContent = Boolean(this.content && this.content.trim().length > 0);
  const hasMedia = Array.isArray(this.media) && this.media.length > 0;
  if (!hasContent && !hasMedia) {
    this.invalidate("content", "Post must contain text content or at least one media item");
  }
});

postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ content: "text", tags: "text" });

export const Post = mongoose.model("Post", postSchema);
