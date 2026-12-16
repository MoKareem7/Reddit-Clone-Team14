import { beforeAll, afterAll, describe, test, expect } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import Community from "../src/modules/communities/community.model.js";
import Membership from "../src/modules/communities/membership.model.js";
import { createToken } from "../src/shared/utils/token.js";

let mongo;
let creator;
let token;
let alpha;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "search_test" });
  await Promise.all([User.init(), Community.init(), Membership.init()]);
  [creator] = await User.create([
    { username: "alice", displayName: "Game Designer", email: "alice@example.test", passwordHash: "test-only" },
    { username: "game_bob", displayName: "Bob", email: "bob@example.test", passwordHash: "test-only" },
    { username: "charlie", displayName: "Charlie", email: "charlie@example.test", passwordHash: "test-only" },
  ]);
  token = createToken(creator._id);
  [alpha] = await Community.create([
    { name: "alpha_games", creatorId: creator._id },
    { name: "video_games", creatorId: creator._id },
    { name: "music", creatorId: creator._id },
  ]);
  await Membership.create({ userId: creator._id, communityId: alpha._id });
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const search = (query) => request(app).get("/api/search").query(query);

describe("Search API", () => {
  test("matches community names case-insensitively, sorts and paginates", async () => {
    const first = await search({ q: "  GAMES ", type: "communities", limit: 1 }).expect(200);
    expect(first.body.results[0]).toMatchObject({ name: "alpha_games", memberCount: 1, isMember: false, isModerator: false });
    expect(first.body.pagination).toEqual({ page: 1, limit: 1, totalItems: 2, totalPages: 2 });
    const second = await search({ q: "games", type: "communities", limit: 1, page: 2 }).expect(200);
    expect(second.body.results.map(c => c.name)).toEqual(["video_games"]);
    const beyond = await search({ q: "games", type: "communities", limit: 1, page: 3 }).expect(200);
    expect(beyond.body.results).toEqual([]);
  });

  test("personalizes community membership for authenticated users", async () => {
    const res = await search({ q: "alpha", type: "communities" }).set("Authorization", `Bearer ${token}`).expect(200);
    expect(res.body.results[0]).toMatchObject({ id: String(alpha._id), isMember: true, isModerator: true });
    const detail = await request(app).get(`/api/communities/${alpha._id}`).set("Authorization", `Bearer ${token}`).expect(200);
    expect(res.body.results[0]).toEqual(detail.body.community);
  });

  test("searches username and display name without exposing private user fields", async () => {
    const res = await search({ q: "GAME", type: "users" }).expect(200);
    expect(res.body.results.map(u => u.username)).toEqual(["alice", "game_bob"]);
    for (const result of res.body.results) {
      expect(result.id).toMatch(/^[a-f0-9]{24}$/);
      expect(result).not.toHaveProperty("email");
      expect(result).not.toHaveProperty("passwordHash");
      expect(result).not.toHaveProperty("_id");
    }
  });

  test("escapes regex characters and returns an empty result with zero total pages", async () => {
    for (const type of ["communities", "users"]) {
      const res = await search({ q: ".*", type }).expect(200);
      expect(res.body).toEqual({ results: [], pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 } });
    }
  });

  test("rejects missing, invalid, repeated and out-of-range parameters", async () => {
    for (const query of [
      { type: "users" }, { q: "  ", type: "users" }, { q: "x".repeat(101), type: "users" },
      { q: "game" }, { q: "game", type: "posts" }, { q: ["a", "b"], type: "users" },
      { q: "game", type: "users", page: 0 }, { q: "game", type: "users", limit: 51 },
      { q: "game", type: "users", page: 1.5 },
    ]) {
      const res = await search(query).expect(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  test("rejects supplied invalid authentication on optional-auth search", async () => {
    const res = await search({ q: "game", type: "users" }).set("Authorization", "Bearer invalid").expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});
