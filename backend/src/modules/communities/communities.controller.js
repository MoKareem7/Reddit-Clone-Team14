import * as communitiesService from "./communities.service.js";
import { discoverCommunities } from "./discovery.service.js";

export async function discover(req, res) {
  res.status(200).json(await discoverCommunities(req.query, req.user?._id));
}

// POST /api/communities
export async function createCommunity(req, res) {
  const community = await communitiesService.createCommunity(req.user._id, req.body);
  res.status(201).json({ community });
}

// GET /api/communities
export async function getCommunities(req, res) {
  const result = await communitiesService.getCommunities(req.query, req.user?._id);
  res.status(200).json(result);
}

// GET /api/communities/:id
export async function getCommunityById(req, res) {
  const community = await communitiesService.getCommunityById(req.params.id, req.user?._id);
  res.status(200).json({ community });
}

// PATCH /api/communities/:id/images
export async function updateImages(req, res) {
  const community = await communitiesService.updateImages(req.params.id, req.user._id, req.body);
  res.json({ community });
}

// GET /api/users/me/communities
export async function getJoinedCommunities(req, res) {
  const communities = await communitiesService.getJoinedCommunities(req.user._id);
  res.status(200).json({ communities });
}

// POST /api/communities/:id/join
export async function joinCommunity(req, res) {
  const community = await communitiesService.joinCommunity(req.params.id, req.user._id);
  res.status(200).json({ community });
}

// DELETE /api/communities/:id/join
export async function leaveCommunity(req, res) {
  const community = await communitiesService.leaveCommunity(req.params.id, req.user._id);
  res.status(200).json({ community });
}
