import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import { startTestDB, clearTestDB, stopTestDB, validUser } from "./helpers.js";

beforeAll(startTestDB);
afterEach(clearTestDB);
afterAll(stopTestDB);

// Registers a user and returns an agent that holds their cookie, plus their id.
async function createLoggedInUser(overrides) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send(validUser(overrides)).expect(201);
  return { agent, id: res.body.user.id };
}

const sign = (payload, secret = process.env.JWT_SECRET) => jwt.sign(payload, secret);
const getMeWithToken = (token) => request(app).get("/api/users/me").set("Cookie", `token=${token}`);
const findWithHash = (id) => User.findById(id).select("+passwordHash").lean();

describe("access protection", () => {
  // Proves both private routes are closed to visitors.
  test.each(["get", "patch"])("%s /api/users/me without login returns 401", async (method) => {
    const res = await request(app)[method]("/api/users/me").send({ bio: "hi" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  // Control: proves a hand-made cookie works, so the 401s below are not a broken setup.
  test("accepts a correctly signed hand-made token", async () => {
    const { id } = await createLoggedInUser();

    await getMeWithToken(sign({ userId: id })).expect(200);
  });

  // Proves tokens made by someone without our secret are refused.
  test("rejects a token signed with the wrong secret", async () => {
    const { id } = await createLoggedInUser();
    const res = await getMeWithToken(sign({ userId: id }, "not_the_real_secret"));

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  // Proves a tampered token is refused.
  test("rejects a token with an edited signature", async () => {
    const { id } = await createLoggedInUser();
    const [header, payload, signature] = sign({ userId: id }).split(".");
    const edited = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    const res = await getMeWithToken(`${header}.${payload}.${edited}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  // Proves sessions end when the token expires.
  test("rejects an expired token", async () => {
    const { id } = await createLoggedInUser();
    const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
    const res = await getMeWithToken(sign({ userId: id, exp: oneMinuteAgo }));

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  // Proves a deleted account cannot keep using its old token.
  test("rejects the token of a deleted user", async () => {
    const { id } = await createLoggedInUser();
    await User.findByIdAndDelete(id);
    const res = await getMeWithToken(sign({ userId: id }));

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});

describe("GET /api/users/me", () => {
  // Proves the owner sees their email but no internal fields.
  test("returns your own profile with email and no internal fields", async () => {
    const { agent, id } = await createLoggedInUser();
    const res = await agent.get("/api/users/me");

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(id);
    expect(res.body.user.email).toBe("test@example.com");
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(res.body.user).not.toHaveProperty("_id");
  });
});

describe("GET /api/users/:id", () => {
  // Proves profiles are public but the email stays private.
  test("returns a profile by id to a visitor, without email or passwordHash", async () => {
    const { id } = await createLoggedInUser();
    const res = await request(app).get(`/api/users/${id}`);

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("test_user");
    expect(res.body.user).not.toHaveProperty("email");
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  // Proves profile links work however the username is capitalised.
  test("finds a user by username with different capitals", async () => {
    const { id } = await createLoggedInUser();
    const res = await request(app).get("/api/users/TEST_User");

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(id);
  });

  // Proves a missing profile is a clean 404, by name or by id.
  test.each([
    ["username", "nobody_here"],
    ["ObjectId", new mongoose.Types.ObjectId().toString()],
  ])("returns 404 for an unknown %s", async (_label, value) => {
    const res = await request(app).get(`/api/users/${value}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("PATCH /api/users/me", () => {
  // Proves the two editable fields are saved.
  test("updates bio and avatarUrl", async () => {
    const { agent, id } = await createLoggedInUser();
    const changes = { bio: "Hello", avatarUrl: "https://example.com/a.png" };
    const res = await agent.patch("/api/users/me").send(changes);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject(changes);
    expect(await User.findById(id).lean()).toMatchObject(changes);
  });

  // Proves input is cleaned and a bio can be removed again.
  test("trims spaces and lets an empty string clear the bio", async () => {
    const { agent, id } = await createLoggedInUser();

    const trimmed = await agent.patch("/api/users/me").send({ bio: "   Hello   " });
    expect(trimmed.body.user.bio).toBe("Hello");

    const cleared = await agent.patch("/api/users/me").send({ bio: "" });
    expect(cleared.status).toBe(200);
    expect((await User.findById(id)).bio).toBe("");
  });

  // Proves protected fields cannot be changed through profile editing.
  test("ignores username, email, displayName and passwordHash", async () => {
    const { agent, id } = await createLoggedInUser();
    const before = await findWithHash(id);

    const res = await agent.patch("/api/users/me").send({
      bio: "new bio",
      username: "hacker",
      email: "hacker@example.com",
      displayName: "Hacker",
      passwordHash: "plain",
    });

    expect(res.status).toBe(200);
    const after = await findWithHash(id);
    for (const field of ["username", "email", "displayName", "passwordHash"]) {
      expect(after[field]).toBe(before[field]);
    }
  });

  // Proves you can only edit yourself, even if you send someone else's id.
  test("never changes another user", async () => {
    const me = await createLoggedInUser();
    const other = await createLoggedInUser({ username: "other_user", email: "other@example.com" });
    const before = await findWithHash(other.id);

    await me.agent
      .patch("/api/users/me")
      .send({ _id: other.id, id: other.id, userId: other.id, bio: "mine" })
      .expect(200);

    expect(await findWithHash(other.id)).toEqual(before);
    expect((await User.findById(me.id)).bio).toBe("mine");
  });

  // Proves the bio limit is exactly 300 characters.
  test("accepts a bio of exactly 300 characters", async () => {
    const { agent } = await createLoggedInUser();
    const res = await agent.patch("/api/users/me").send({ bio: "a".repeat(300) });

    expect(res.status).toBe(200);
  });

  // Proves bad values are refused and the offending field is named.
  test.each([
    ["bio of 301 characters", "bio", "a".repeat(301)],
    ["javascript: avatarUrl", "avatarUrl", "javascript:alert(1)"],
    ["non-string bio", "bio", 123],
  ])("rejects a %s with 400", async (_label, field, value) => {
    const { agent, id } = await createLoggedInUser();
    const res = await agent.patch("/api/users/me").send({ [field]: value });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details[0].field).toBe(field);
    expect((await User.findById(id))[field]).toBe("");
  });

  // Proves a request that would change nothing is reported as a mistake.
  test.each([
    ["an empty body", {}],
    ["only protected fields", { username: "hacker" }],
  ])("returns 400 for %s", async (_label, body) => {
    const { agent } = await createLoggedInUser();
    const res = await agent.patch("/api/users/me").send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
