import mongoose from "mongoose";
import User from "./user.model.js";
import { AppError } from "../../shared/utils/AppError.js";

// The ONLY fields a user is allowed to change on their own profile
const EDITABLE_FIELDS = ["bio", "avatarUrl"];

// Find a user by id OR username
// (contract: "ObjectId or stored lowercase username")
export async function getById(idOrUsername) {
  const value = String(idOrUsername).trim();

  const user = mongoose.isValidObjectId(value)
    ? await User.findById(value)                              // looks like an id → search by _id
    : await User.findOne({ username: value.toLowerCase() });  // otherwise → username, lowercase

  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
}

// Update the logged-in user's profile (only bio and avatarUrl)
export async function updateProfile(userId, data = {}) {
  // 1. Copy ONLY the allowed fields.
  //    Anything else (displayName, username, email, passwordHash, _id...) is ignored.
  const updates = {};
  for (const field of EDITABLE_FIELDS) {
    if (data[field] !== undefined) {
      if (typeof data[field] !== "string") {
        throw new AppError(400, `${field} must be text`, { field });
      }
      updates[field] = data[field].trim(); // "" is allowed and clears the field
    }
  }

  // 2. Nothing allowed was sent → tell them what they CAN change
  if (Object.keys(updates).length === 0) {
    throw new AppError(400, `Nothing to update. You can edit: ${EDITABLE_FIELDS.join(", ")}`);
  }

  // 3. Save and return the updated user
  const user = await User.findByIdAndUpdate(userId, updates, {
    returnDocument: "after", // return the user AFTER the update
    runValidators: true, // check the model rules (bio max 300, avatar must be http(s) or empty)
  });

  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
}