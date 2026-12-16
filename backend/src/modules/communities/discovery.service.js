import mongoose from "mongoose";
import Community from "./community.model.js";
import Membership from "./membership.model.js";
import { formatCommunity } from "./communities.service.js";
import { AppError } from "../../shared/utils/AppError.js";
import { parsePagination, paginationResult } from "../../shared/utils/pagination.js";

// Communities currently have no stored topic field. Classify existing names and
// descriptions deterministically; a community can belong to several topics.
const topics = [
  ["games", "Gaming", /gam(e|es|ing|er)|esports|minecraft|playstation|xbox|nintendo/i],
  ["technology", "Technology", /programming|cod(e|ing)|software|tech(nology)?|computer|javascript|python|robot|develop(er|ment)/i],
  ["entertainment", "Movies & entertainment", /movies?|films?|cinema|television|anime|manga|music|series|entertainment/i],
  ["culture", "Internet culture", /memes?|humou?r|funny|comedy|internet culture/i],
  ["education", "Learning & education", /educat|learn|study|school|university|student|books?|reading|writing/i],
  ["sports", "Sports & fitness", /sport|football|soccer|basketball|volleyball|fitness|workout|gym|running/i],
  ["travel", "Places & travel", /travel|tourism|countries|cities|egypt|cairo|middle east|dubai/i],
  ["business", "Business & finance", /business|finance|invest|econom|career|jobs?|startup/i],
  ["lifestyle", "Lifestyle & hobbies", /lifestyle|fashion|beauty|skincare|food|cooking|craft|photograph|art|design|gardening/i],
  ["discussion", "Stories & discussion", /stories|story|questions?|advice|confessions?|discuss|friends/i],
].map(([id, label, pattern]) => ({ id, label, filter: { $or: [{ name: pattern }, { description: pattern }] } }));

topics.push({ id: "other", label: "Other interests", filter: { $nor: topics.map(topic => topic.filter) } });

export async function discoverCommunities(query = {}, userId = null) {
  const { page, limit, skip } = parsePagination(query);
  const topicId = query.topic ?? "all";
  const selected = topics.find(topic => topic.id === topicId);
  if (topicId !== "all" && !selected) throw new AppError(400, "Unknown community topic", { field: "topic" });

  const userObjectId = userId ? new mongoose.Types.ObjectId(String(userId)) : null;
  const facet = {
    featured: [{$sort: { isMember: 1, memberCount: -1, name: 1, _id: 1 }}, { $limit: 6 }],
    ranked: [...(selected ? [{ $match: selected.filter }] : []), { $skip: skip }, { $limit: limit }],
    total: [...(selected ? [{ $match: selected.filter }] : []), { $count: "count" }],
  };
  for (const topic of topics) {
    facet[`preview_${topic.id}`] = [{ $match: topic.filter }, { $limit: 4 }];
    facet[`count_${topic.id}`] = [{ $match: topic.filter }, { $count: "count" }];
  }

  const [result] = await Community.aggregate([
    { $lookup: {
      from: Membership.collection.name, localField: "_id", foreignField: "communityId", as: "membershipStats",
      pipeline: [{ $group: { _id: null, count: { $sum: 1 }, joined: { $max: { $eq: ["$userId", userObjectId] } } } }],
    } },
    { $set: {
      memberCount: { $ifNull: [{ $first: "$membershipStats.count" }, 0] },
      isMember: { $ifNull: [{ $first: "$membershipStats.joined" }, false] },
    } },
    { $unset: "membershipStats" },
    { $sort: { memberCount: -1, name: 1, _id: 1 } },
    { $facet: facet },
  ]);
  const format = docs => docs.map(doc => formatCommunity(doc, userId, doc.memberCount, doc.isMember));
  return {
    featured: format(result.featured),
    topics: topics.map(({ id, label }) => ({
      id, label, count: result[`count_${id}`][0]?.count ?? 0, communities: format(result[`preview_${id}`]),
    })),
    communities: format(result.ranked),
    pagination: paginationResult(page, limit, result.total[0]?.count ?? 0),
  };
}
