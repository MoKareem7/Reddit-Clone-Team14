import mongoose from "mongoose";
import Community from "./community.model.js";
import Membership from "./membership.model.js";
import { AppError } from "../../shared/utils/AppError.js";

// Convert a community document into the API response format.
async function serializeCommunity(community, userId = null) {
  const communityId = community._id;
  const creatorId = String(community.creatorId);
  const memberCount = await Membership.countDocuments({
    communityId,
  });

  const isMember = userId
    ? Boolean(await Membership.exists({ communityId, userId }))
    : false;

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

// GET /api/communities
export async function getCommunities({ page = 1, limit = 10 } = {}, userId = null) {
  // Query parameters arrive as strings; reject invalid pagination.
  if (![page, limit].every(value =>
    (typeof value === "number" || typeof value === "string") &&
    /^[0-9]+$/.test(String(value)) && Number.isSafeInteger(Number(value))
  )) {
    throw new AppError(400, "Invalid pagination");
  }

  page = Number(page);
  limit = Number(limit);
  const skip = (page - 1) * limit;

  if (page < 1 || limit < 1 || limit > 50 || !Number.isSafeInteger(skip)) {
    throw new AppError(400, "Invalid pagination");
  }

  const [documents, totalItems] = await Promise.all([
    Community.find().sort({ name: 1, _id: 1 }).skip(skip).limit(limit),
    Community.countDocuments(),
  ]);

  const communities = await Promise.all(
    documents.map(community => serializeCommunity(community, userId))
  );

  return {
    communities,
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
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
