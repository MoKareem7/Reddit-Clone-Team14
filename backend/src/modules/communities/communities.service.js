import mongoose from "mongoose";
import Community from "./community.model.js";
import Membership from "./membership.model.js";
import { AppError } from "../../shared/utils/AppError.js";
import { parsePagination, paginationResult } from "../../shared/utils/pagination.js";

// Convert a community document into the API response format.
export async function serializeCommunity(community, userId = null) {
  const communityId = community._id;
  const memberCount = await Membership.countDocuments({
    communityId,
  });

  const isMember = userId
    ? Boolean(await Membership.exists({ communityId, userId }))
    : false;

  return formatCommunity(community, userId, memberCount, isMember);
}

export function formatCommunity(community, userId, memberCount, isMember) {
  const communityId = community._id;
  const creatorId = String(community.creatorId);
  // The creator remains a moderator even after leaving the community.
  const isModerator = userId ? creatorId === String(userId) : false;

  return {
    id: String(communityId),
    name: community.name,
    description: community.description ?? "",
    creatorId,
    iconUrl: community.iconUrl ?? "",
    bannerUrl: community.bannerUrl ?? "",
    memberCount,
    isMember,
    isModerator,
    createdAt: community.createdAt,
    updatedAt: community.updatedAt,
  };
}

// POST /api/communities
export async function createCommunity(userId, data) {
  const { name, description, iconUrl, bannerUrl } = data ?? {};

  // Create both documents in the same transaction.
  const community = await mongoose.connection.transaction(async (session) => {
    const [createdCommunity] = await Community.create(
      [{ name, description, iconUrl, bannerUrl, creatorId: userId }],
      { session }
    );

    await Membership.create(
      [{ userId, communityId: createdCommunity._id }],
      { session }
    );

    return createdCommunity;
  });

  return serializeCommunity(community, userId);
}

// Validate the ID and find the community before operating on it.
async function findCommunity(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(400, "Invalid community ID");
  }

  const community = await Community.findById(id);
  if (!community) {
    throw new AppError(404, "Community not found");
  }

  return community;
}

// PATCH /api/communities/:id/images (community creator only)
export async function updateImages(id, userId, data = {}) {
  const community = await findCommunity(id);

  if (String(community.creatorId) !== String(userId)) {
    throw new AppError(403, "Only the community moderator can update its images");
  }

  const updates = {};
  for (const field of ["iconUrl", "bannerUrl"]) {
    if (data?.[field] === undefined) continue;
    const value = data[field];
    if (typeof value !== "string" || (value.trim() && !/^https?:\/\/\S+$/i.test(value.trim()))) {
      throw new AppError(400, "Invalid image URL", { field });
    }
    updates[field] = value.trim();
  }

  if (!Object.keys(updates).length) {
    throw new AppError(400, "Select an image to update");
  }

  Object.assign(community, updates);
  await community.save();
  return serializeCommunity(community, userId);
}

// GET /api/communities
export async function getCommunities(query = {}, userId = null) {
  const { page, limit, skip } = parsePagination(query);

  const [documents, totalItems] = await Promise.all([
    Community.find().sort({ name: 1, _id: 1 }).skip(skip).limit(limit),
    Community.countDocuments(),
  ]);

  const communities = await Promise.all(
    documents.map(community => serializeCommunity(community, userId))
  );

  return {
    communities,
    pagination: paginationResult(page, limit, totalItems),
  };
}

// GET /api/communities/:id
export async function getCommunityById(id, userId = null) {
  const community = await findCommunity(id);
  return serializeCommunity(community, userId);
}

// GET /api/users/me/communities
export async function getJoinedCommunities(userId) {
  const communityIds = await Membership.distinct("communityId", { userId });
  const communities = await Community.find({ _id: { $in: communityIds } })
    .sort({ name: 1, _id: 1 });

  return Promise.all(
    communities.map(community => serializeCommunity(community, userId))
  );
}

// POST /api/communities/:id/join
export async function joinCommunity(id, userId) {
  const community = await findCommunity(id);
  const membership = { communityId: community._id, userId };

  // Upsert creates a membership only when it does not already exist.
  try {
    await Membership.updateOne(
      membership,
      { $setOnInsert: { ...membership, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true, timestamps: false }
    );
  } catch (error) {
    // Concurrent joins may race on the unique membership index.
    if (error.code !== 11000 || !await Membership.exists(membership)) throw error;
  }

  return serializeCommunity(community, userId);
}

// DELETE /api/communities/:id/join
export async function leaveCommunity(id, userId) {
  const community = await findCommunity(id);
  await Membership.deleteOne({ communityId: community._id, userId });

  return serializeCommunity(community, userId);
}
