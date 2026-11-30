// Decides EXACTLY which user fields are sent to the frontend.
// Never send a raw Mongoose document.

// Safe for anyone to see (public profile, search results)
export function toPublicUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName ?? "",
    bio: user.bio ?? "",
    avatarUrl: user.avatarUrl ?? "",
    createdAt: user.createdAt,
  };
}

// Only for the account owner (register, login, GET/PATCH /me)
export function toPrivateUser(user) {
  return { ...toPublicUser(user), email: user.email };
}