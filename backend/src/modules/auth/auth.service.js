import bcrypt from "bcrypt";
import User from "../users/user.model.js";
import { AppError } from "../../shared/utils/AppError.js";
import { createToken } from "../../shared/utils/token.js";

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything after 72 bytes

export async function register({ username, email, password, displayName } = {}) {
  // 1. Required fields
  if (!username || !email || !password) {
    throw new AppError(400, "Username, email and password are required");
  }

  // 2. Password: text, at least 8 characters, at most 72 bytes
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`, { field: "password" });
  }
  if (!/[A-Z]/.test(password)) {
    throw new AppError(400, "Password must contain at least one capital letter", { field: "password" });
  }
  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    throw new AppError(400, "Password is too long", { field: "password" });
  }

  // 3. Clean the input (same way the model stores it)
  const cleanUsername = String(username).trim().toLowerCase();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanDisplayName = displayName ? String(displayName).trim() : "";

  // 4. Username and email must not be taken
  if (await User.exists({ username: cleanUsername })) {
    throw new AppError(409, "That username is already taken", { field: "username" });
  }
  if (await User.exists({ email: cleanEmail })) {
    throw new AppError(409, "That email is already registered", { field: "email" });
  }

  // 5. Hash the password with a random salt
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const passwordHash = await bcrypt.hash(password, salt);

  // 6. Save the user (the model checks the username/email/displayName rules)
  const user = await User.create({
    username: cleanUsername,
    email: cleanEmail,
    displayName: cleanDisplayName,
    passwordHash,
  });

  // 7. Return the user and a login token
  return { user, token: createToken(user._id) };
}

// Contract: body is { email, password }. A username in the "email" box also works.
// "identifier" is still accepted so older frontend code doesn't break.
export async function login({ email, identifier, password } = {}) {
  // 1. Required fields
  const value = String(email ?? identifier ?? "").trim().toLowerCase();
  if (!value || !password) {
    throw new AppError(400, "Email and password are required");
  }

  // 2. Find the user: "@" means email, otherwise username (both are stored lowercase)
  const query = value.includes("@") ? { email: value } : { username: value };
  const user = await User.findOne(query).select("+passwordHash");

  // 3. Check the password
  const ok = user && (await bcrypt.compare(String(password), user.passwordHash));

  // 4. Same message whether the user doesn't exist or the password is wrong
  if (!ok) {
    throw new AppError(401, "Invalid email or password");
  }

  // 5. Return the user and a login token
  return { user, token: createToken(user._id) };
}