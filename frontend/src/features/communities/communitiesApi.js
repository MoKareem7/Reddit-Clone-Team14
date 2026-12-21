import { api } from "../../shared/api/client.js";

export const createCommunity = (data) => api.post("/communities", data);
export const updateCommunityImages = (id, data) => api.patch(`/communities/${encodeURIComponent(id)}/images`, data);

export function getCommunities({ page = 1, limit = 10 } = {}) {
  const query = new URLSearchParams({ page, limit });
  return api.get(`/communities?${query}`);
}

export function discoverCommunities({ topic = "all", page = 1, limit = 10, signal } = {}) {
  return api.get(`/communities/discover?${new URLSearchParams({ topic, page, limit })}`, { signal });
}

export const getCommunityById = (id, options = {}) => api.get(`/communities/${encodeURIComponent(id)}`, options);

export const getJoinedCommunities = () => api.get("/users/me/communities");

export const joinCommunity = (id) => api.post(`/communities/${encodeURIComponent(id)}/join`);

export const leaveCommunity = (id) => api.delete(`/communities/${encodeURIComponent(id)}/join`);
