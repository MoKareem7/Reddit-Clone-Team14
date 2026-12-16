import { describe, test, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import Community from "../src/modules/communities/community.model.js";
import Membership from "../src/modules/communities/membership.model.js";
import { createToken } from "../src/shared/utils/token.js";

const base = "/api/communities";
let replica;
let creatorToken;
let memberToken;
let creatorId;
const previousSecret = process.env.JWT_SECRET;

beforeAll(async () => {
  // Always use a disposable replica set, never the team's Atlas database.
  process.env.JWT_SECRET = "communities-test-secret-not-for-production";
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replica.getUri(), { dbName: "communities_test" });
  await Promise.all([User.init(), Community.init(), Membership.init()]);
  const [creator, member] = await User.create([
    { username: "test_creator", email: "creator@example.test", passwordHash: "unused-test-hash" },
    { username: "test_member", email: "member@example.test", passwordHash: "unused-test-hash" },
  ]);
  creatorId = String(creator._id);
  creatorToken = createToken(creator._id);
  memberToken = createToken(member._id);
}, 120000);

beforeEach(async () => {
  await Membership.deleteMany({});
  await Community.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await replica?.stop();
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

function asCreator(req) {
  return req.set("Cookie", "token=" + creatorToken);
}

function asMember(req) {
  return req.set("Authorization", "Bearer " + memberToken);
}

async function createCommunity(name = "gaming") {
  const response = await asCreator(request(app).post(base))
    .send({ name, description: "Games" }).expect(201);
  return response.body.community;
}

describe("Community endpoints", () => {
  test("discovery ranks actual membership counts and filters topic previews without requiring login", async () => {
    const game = await createCommunity("gaming");
    const tech = (await asCreator(request(app).post(base)).send({ name: "programming", description: "Software and Python" }).expect(201)).body.community;
    await asMember(request(app).post(`${base}/${game.id}/join`)).expect(200);
    const result = await request(app).get(`${base}/discover`).expect(200);
    expect(result.body.communities.map(c => c.id)).toEqual([game.id, tech.id]);
    expect(result.body.featured[0]).toMatchObject({ id: game.id, memberCount: 2, isMember: false });
    expect(result.body.topics.find(t => t.id === "technology")).toMatchObject({ count: 1, communities: [{ id: tech.id }] });
    const filtered = await asMember(request(app).get(`${base}/discover?topic=games&limit=1`)).expect(200);
    expect(filtered.body.communities).toHaveLength(1);
    expect(filtered.body.communities[0]).toMatchObject({ id: game.id, isMember: true, memberCount: 2 });
    expect(filtered.body.featured[0].id).toBe(tech.id);
    expect(filtered.body.pagination).toEqual({ page: 1, limit: 1, totalItems: 1, totalPages: 1 });
  });

  test("discovery handles an empty database and rejects invalid topic, pagination and authentication", async () => {
    const result = await request(app).get(`${base}/discover`).expect(200);
    expect(result.body.communities).toEqual([]);
    expect(result.body.featured).toEqual([]);
    expect(result.body.topics.every(t => t.count === 0)).toBe(true);
    expect(result.body.pagination.totalPages).toBe(0);
    await request(app).get(`${base}/discover?topic=unknown`).expect(400);
    await request(app).get(`${base}/discover?limit=51`).expect(400);
    await request(app).get(`${base}/discover`).set("Authorization", "Bearer invalid").expect(401);
  });

  test("registration and login issue a cookie that can access communities and the user profile", async () => {
    const credentials = { username: "integration_user", email: "integration@example.test", password: "integration-password" };
    const agent = request.agent(app);
    const registered = await agent.post("/api/auth/register").send(credentials).expect(201);
    expect(registered.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    expect(registered.body.user).toMatchObject({ username: credentials.username, email: credentials.email });
    expect(registered.body.user.id).toMatch(/^[a-f0-9]{24}$/);
    expect(registered.body.user).not.toHaveProperty("passwordHash");
    await agent.post("/api/auth/logout").expect(204);
    const login = await agent.post("/api/auth/login").send({ email: credentials.email, password: credentials.password }).expect(200);
    expect(login.body.user.id).toBe(registered.body.user.id);
    expect(login.body.user).not.toHaveProperty("passwordHash");
    const created = await agent.post(base).send({ name: "integration_community" }).expect(201);
    expect(created.body.community.creatorId).toBe(login.body.user.id);
    const joined = await agent.get("/api/users/me/communities").expect(200);
    expect(joined.body.communities.map(c => c.id)).toEqual([created.body.community.id]);
    const profile = await agent.get("/api/users/" + credentials.username).expect(200);
    expect(profile.body.user.id).toBe(login.body.user.id);
    expect(profile.body.user).not.toHaveProperty("email");
  });

  test("POST /api/communities creates a community and its creator membership", async () => {
    const community = await createCommunity();
    expect(community).toMatchObject({
      name: "gaming", description: "Games", creatorId,
      memberCount: 1, isMember: true, isModerator: true,
    });
    expect(await Community.exists({ _id: community.id })).not.toBeNull();
    expect(await Membership.countDocuments({ communityId: community.id, userId: creatorId })).toBe(1);
  });

  test("GET /api/communities lists and paginates communities", async () => {
    await createCommunity("zebra");
    await createCommunity("alpha");
    const response = await request(app).get(base + "?page=1&limit=1").expect(200);
    expect(response.body.communities).toHaveLength(1);
    expect(response.body.communities[0]).toMatchObject({ name: "alpha", isMember: false });
    expect(response.body.pagination).toEqual({ page: 1, limit: 1, totalItems: 2, totalPages: 2 });
    const second = await request(app).get(base + "?page=2&limit=1").expect(200);
    expect(second.body.communities[0].name).toBe("zebra");
  });

  test("GET /api/communities/:id works anonymously and personalizes for members", async () => {
    const community = await createCommunity();
    const path = base + "/" + community.id;
    const anonymous = await request(app).get(path).expect(200);
    expect(anonymous.body.community).toMatchObject({ id: community.id, isMember: false, isModerator: false });
    const authenticated = await asCreator(request(app).get(path)).expect(200);
    expect(authenticated.body.community).toMatchObject({ isMember: true, isModerator: true });
  });

  test("POST /api/communities/:id/join is idempotent", async () => {
    const community = await createCommunity();
    const path = base + "/" + community.id + "/join";
    for (let i = 0; i < 2; i++) {
      const response = await asMember(request(app).post(path)).expect(200);
      expect(response.body.community).toMatchObject({ memberCount: 2, isMember: true, isModerator: false });
    }
    expect(await Membership.countDocuments({ communityId: community.id })).toBe(2);
  });

  test("GET /api/users/me/communities returns only joined communities", async () => {
    const community = await createCommunity("gaming");
    await createCommunity("music");
    await asMember(request(app).post(base + "/" + community.id + "/join")).expect(200);
    const response = await asMember(request(app).get("/api/users/me/communities")).expect(200);
    expect(response.body.communities.map(c => c.id)).toEqual([community.id]);
  });

  test("DELETE /api/communities/:id/join removes membership and is idempotent", async () => {
    const community = await createCommunity();
    const path = base + "/" + community.id + "/join";
    await asMember(request(app).post(path)).expect(200);
    for (let i = 0; i < 2; i++) {
      const response = await asMember(request(app).delete(path)).expect(200);
      expect(response.body.community).toMatchObject({ memberCount: 1, isMember: false });
    }
    expect(await Membership.countDocuments({ communityId: community.id })).toBe(1);
    const mine = await asMember(request(app).get("/api/users/me/communities")).expect(200);
    expect(mine.body.communities).toEqual([]);
  });

  test("requires authentication for writes and joined-community lists", async () => {
    const community = await createCommunity();
    await request(app).post(base).send({ name: "unauthenticated" }).expect(401);
    await request(app).post(base + "/" + community.id + "/join").expect(401);
    await request(app).delete(base + "/" + community.id + "/join").expect(401);
    await request(app).get("/api/users/me/communities").expect(401);
    await request(app).get(base).set("Authorization", "Bearer invalid").expect(401);
  });

  test("rejects invalid IDs, pagination, names and missing communities", async () => {
    await request(app).get(base + "?page=0").expect(400);
    await request(app).get(base + "/invalid").expect(400);
    await request(app).get(base + "/" + new mongoose.Types.ObjectId()).expect(404);
    const invalid = await asCreator(request(app).post(base)).send({ name: "x" }).expect(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(await Community.countDocuments()).toBe(0);
  });

  test("rejects duplicate community names without creating another membership", async () => {
    const community = await createCommunity("duplicate_test");
    const duplicate = await asMember(request(app).post(base)).send({ name: "duplicate_test" }).expect(409);
    expect(duplicate.body.error.code).toBe("CONFLICT");
    expect(await Community.countDocuments()).toBe(1);
    expect(await Membership.countDocuments({ communityId: community.id })).toBe(1);
  });
});
