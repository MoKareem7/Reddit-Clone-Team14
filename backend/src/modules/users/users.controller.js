import * as usersService from "./users.service.js";
import { toPublicUser, toPrivateUser } from "./user.serializer.js";

// GET /api/users/me   (requireAuth runs first)
// Your own account → includes email
export async function getMe(req, res) {
  res.json({ user: toPrivateUser(req.user) });
}

// GET /api/users/:id   (public)
// Someone's profile → NO email
export async function getUser(req, res) {
  const user = await usersService.getById(req.params.id);
  res.json({ user: toPublicUser(user) });
}

// PATCH /api/users/me   (requireAuth runs first)
// Your own account → includes email
export async function updateMe(req, res) {
  const user = await usersService.updateProfile(req.user._id, req.body);
  res.json({ user: toPrivateUser(user) });
}