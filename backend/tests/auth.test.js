import request from "supertest";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import { startTestDB, clearTestDB, stopTestDB, validUser } from "./helpers.js";

beforeAll(startTestDB);
afterEach(clearTestDB);
afterAll(stopTestDB);

const register = (body) => request(app).post("/api/auth/register").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);

// The "token=..." Set-Cookie header of a response, if any.
const tokenCookie = (res) => res.headers["set-cookie"]?.find((c) => c.startsWith("token="));

describe("POST /api/auth/register", () => {
  // Proves a new account is returned in the public shape, with nothing internal leaked.
  test("returns 201 and a safe user object", async () => {
    const res = await register(validUser());

    expect(res.status).toBe(201);
    expect(typeof res.body.user.id).toBe("string");
    expect(res.body.user.username).toBe("test_user");
    expect(res.body.user.email).toBe("test@example.com");
    for (const secret of ["_id", "__v", "passwordHash"]) {
      expect(res.body.user).not.toHaveProperty(secret);
    }
  });

  // Proves non-browser clients get the JWT in the body, as the API contract shows.
  test("returns the token in the response body", async () => {
    const res = await register(validUser());

    expect(res.body).toEqual({ user: expect.any(Object), token: expect.any(String) });
  });

  // Proves page JavaScript cannot read the session cookie.
  test("sets an httpOnly token cookie", async () => {
    const res = await register(validUser());

    expect(tokenCookie(res)).toBeDefined();
    expect(tokenCookie(res)).toMatch(/^token=[^;]+;/);
    expect(tokenCookie(res)).toMatch(/HttpOnly/i);
  });

  // Proves capitals cannot create look-alike accounts.
  test("saves username and email in lowercase", async () => {
    const res = await register(validUser({ username: "Test_User", email: "TEST@Example.com" }));

    expect(res.status).toBe(201);
    const saved = await User.findById(res.body.user.id);
    expect(saved.username).toBe("test_user");
    expect(saved.email).toBe("test@example.com");
  });

  // Proves the password is never stored as typed.
  test("stores a bcrypt hash with cost 10, not the plain password", async () => {
    await register(validUser());

    const saved = await User.findOne({ username: "test_user" }).select("+passwordHash");
    expect(saved.passwordHash).not.toBe("password123");
    expect(saved.passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });

  // Proves usernames are unique regardless of capitals.
  test("rejects a duplicate username (different capitals) with 409", async () => {
    await register(validUser());
    const res = await register(validUser({ username: "TEST_User", email: "other@example.com" }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
    expect(res.body.error.details[0].field).toBe("username");
  });

  // Proves one email can only own one account.
  test("rejects a duplicate email with 409", async () => {
    await register(validUser());
    const res = await register(validUser({ username: "other_user" }));

    expect(res.status).toBe(409);
    expect(res.body.error.details[0].field).toBe("email");
  });

  // Proves the unique index protects against a race that the "exists" check can miss.
  test("lets only one of two simultaneous registrations with the same username win", async () => {
    const results = await Promise.all([
      register(validUser({ email: "one@example.com" })),
      register(validUser({ email: "two@example.com" })),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  // Proves each rule rejects bad input and names the field at fault.
  test.each([
    ["username that is too short", "username", "ab"],
    ["username of 26 characters", "username", "a".repeat(26)],
    ["username with a hyphen", "username", "test-user"],
    ["username with a space", "username", "test user"],
    ["malformed email", "email", "not-an-email"],
    ["password that is too short", "password", "short"],
    ["password of 73 bytes", "password", "a".repeat(73)],
  ])("rejects a %s with 400", async (_label, field, value) => {
    const res = await register(validUser({ [field]: value }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details[0].field).toBe(field);
    expect(await User.countDocuments()).toBe(0);
  });

  // Proves username, email and password are all required.
  test.each(["username", "email", "password"])("rejects a missing %s with 400", async (field) => {
    const body = validUser();
    delete body[field];
    const res = await register(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await register(validUser());
  });

  // Proves the right credentials log the user in.
  test("returns 200 with the user's email and a token cookie", async () => {
    const res = await login({ email: "test@example.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("test@example.com");
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(tokenCookie(res)).toMatch(/HttpOnly/i);
  });

  // Proves non-browser clients get the JWT in the body, as the API contract shows.
  test("returns the token in the response body", async () => {
    const res = await login({ email: "test@example.com", password: "password123" });

    expect(res.body.token).toEqual(expect.any(String));
  });

  // Proves typing capitals in the email still works.
  test("treats the email as case-insensitive", async () => {
    const res = await login({ email: "TEST@Example.COM", password: "password123" });

    expect(res.status).toBe(200);
  });

  // Proves a username typed into the email box works too.
  test("accepts a username in the email field", async () => {
    const res = await login({ email: "Test_User", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("test_user");
  });

  // Proves a wrong password is refused.
  test("rejects a wrong password with 401", async () => {
    const res = await login({ email: "test@example.com", password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
    expect(tokenCookie(res)).toBeUndefined();
  });

  // Proves the error does not reveal which accounts exist.
  test("gives an unknown user the same 401 message as a wrong password", async () => {
    const wrong = await login({ email: "test@example.com", password: "wrong-password" });
    const unknown = await login({ email: "nobody@example.com", password: "password123" });

    expect(unknown.status).toBe(401);
    expect(unknown.body.error.message).toBe(wrong.body.error.message);
  });

  // Proves both fields are required.
  test.each([
    ["email", { password: "password123" }],
    ["password", { email: "test@example.com" }],
    ["email and password", {}],
  ])("rejects a missing %s with 400", async (_label, body) => {
    const res = await login(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/auth/logout", () => {
  // An agent keeps cookies between requests, like a browser.
  async function loggedInAgent() {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send(validUser()).expect(201);
    await agent.get("/api/users/me").expect(200);
    return agent;
  }

  // Proves logout answers with "No Content".
  test("returns 204 when logged in", async () => {
    const agent = await loggedInAgent();
    const res = await agent.post("/api/auth/logout");

    expect(res.status).toBe(204);
  });

  // Proves the session really ends: the cookie is emptied and /me is closed again.
  test("clears the cookie so /me returns 401 afterwards", async () => {
    const agent = await loggedInAgent();
    const res = await agent.post("/api/auth/logout");

    expect(tokenCookie(res)).toMatch(/^token=;.*Expires=Thu, 01 Jan 1970/i);
    await agent.get("/api/users/me").expect(401);
  });

  // Proves only a logged-in user can log out.
  test("returns 401 when not logged in", async () => {
    const res = await request(app).post("/api/auth/logout");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});
