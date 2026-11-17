import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatarUrl: {
      type: String,
      // require:true,
    },
    bio: {
      type: String,
      default: "",
      trim: true,
    },
    roles: {
      type: [String],
      enum: ["user", "moderator", "admin"],
      default: ["user"],
    },
    refreshToken: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ username: "text", name: "text" });

userSchema.pre("save",async function () {
  if(this.isModified("password")){
    this.password = await bcrypt.hash(this.password,10)
  }
})

userSchema.methods.isPasswordCorrect = async function(password) {
  

  return await bcrypt.compare(password,this.password)
}


userSchema.methods.generateAcesstoken = function () {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      name: this.name,
      username: this.username,
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "1d",
    }
  );
};

userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "15d",
    }
  );
};

export const User = mongoose.model("User", userSchema);
export { User as Users };
