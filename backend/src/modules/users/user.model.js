import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      lowercase: true, // "Aly_Test" is saved as "aly_test"
      minlength: [3, "Username must be 3-25 characters"],
      maxlength: [25, "Username must be 3-25 characters"],
      match: [/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers and _"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    displayName: {
      type: String,
      trim: true,
      default: "",
      maxlength: [50, "Display name can be at most 50 characters"],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // hidden unless you ask: .select("+passwordHash")
    },
    bio: {
      type: String,
      trim: true,
      default: "",
      maxlength: [300, "Bio can be at most 300 characters"],
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
        message: "Avatar must be an http(s) URL",
      },
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

export default mongoose.model("User", userSchema);