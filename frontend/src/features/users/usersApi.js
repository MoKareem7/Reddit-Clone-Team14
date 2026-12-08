import { api } from "../../shared/api/client";

// Get anyone's public profile. idOrUsername can be a user id or a username.
export const getUser = (idOrUsername) =>
  api.get(`/users/${encodeURIComponent(idOrUsername)}`);

// Edit your own profile. data: { bio?, avatarUrl? }
export const updateMe = (data) => api.patch("/users/me", data);