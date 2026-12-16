import Community from "../communities/community.model.js";
import { serializeCommunity } from "../communities/communities.service.js";
import User from "../users/user.model.js";
import { toPublicUser } from "../users/user.serializer.js";
import { AppError } from "../../shared/utils/AppError.js";
import { parsePagination, paginationResult } from "../../shared/utils/pagination.js";

export async function search({ q, type, ...query } = {}, userId = null) {
  if (typeof q !== "string" || !q.trim() || q.trim().length > 100) {
    throw new AppError(400, "Search query must contain 1–100 characters", { field: "q" });
  }
  if (type !== "communities" && type !== "users") {
    throw new AppError(400, "Search type must be communities or users", { field: "type" });
  }
  const { page, limit, skip } = parsePagination(query);
  // Treat user input literally, never as an executable regular expression.
  const pattern = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const byCommunity = type === "communities";
  const Model = byCommunity ? Community : User;
  const filter = byCommunity ? { name: pattern } : {
    $or: [{ username: pattern }, { displayName: pattern }],
  };
  const [documents, totalItems] = await Promise.all([
    Model.find(filter).sort({ [byCommunity ? "name" : "username"]: 1, _id: 1 }).skip(skip).limit(limit),
    Model.countDocuments(filter),
  ]);

  const results = byCommunity
    ? await Promise.all(documents.map(community => serializeCommunity(community, userId)))
    : documents.map(toPublicUser);

  return { results, pagination: paginationResult(page, limit, totalItems) };
}
