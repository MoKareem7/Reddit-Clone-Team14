import request from "supertest";
import { ipKeyGenerator } from "express-rate-limit";
import app from "../src/app.js";
import User from "../src/modules/users/user.model.js";
import { loginLimiter, registerLimiter } from "../src/shared/middleware/rateLimit.js";
import { startTestDB, clearTestDB, stopTestDB, validUser } from "./helpers.js";

// Turn the limiters on for this file only (they are skipped in tests by default).
process.env.RATE_LIMIT_IN_TESTS = "true";

// Forget the counts for the test client, so each test starts from zero.
async function resetLimits() {
  for (const ip of ["127.0.0.1", "::ffff:127.0.0.1"]) {
    await loginLimiter.resetKey(ipKeyGenerator(ip));
    await registerLimiter.resetKey(ipKeyGenerator(ip));
  }
}

beforeAll(startTestDB);
beforeEach(resetLimits);
afterEach(clearTestDB);
afterAll(async () => {
  delete process.env.RATE_LIMIT_IN_TESTS;
  await stopTestDB();
});

const register = (body) => request(app).post("/api/auth/register").send(body);
const login = (password) =>
  request(app).post("/api/auth/login").send({ email: "test@example.com", password });

const newUser = (n) => validUser({ username: `user_${n}`, email: `user${n}@example.com` });

function expectRateLimited(res, message) {
  expect(res.status).toBe(429);
  expect(res.body).toEqual({ error: { code: "RATE_LIMITED", message } });
  expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
}

describe("login rate limit", () => {
  const MESSAGE = "Too many login attempts. Please try again in 15 minutes.";

  beforeEach(async () => {
    await register(validUser()).expect(201);
  });

  // Proves password guessing is cut off after 10 wrong tries.
  test("blocks the 11th attempt after 10 failed logins", async () => {
    for (let i = 0; i < 10; i++) {
      await login("wrong-password").expect(401);
    }

    expectRateLimited(await login("wrong-password"), MESSAGE);
  });

  // Proves normal users are never blocked for logging in correctly.
  test("does not count successful logins", async () => {
    for (let i = 0; i < 12; i++) {
      await login("password123").expect(200);
    }
  });
});

describe("sign-up rate limit", () => {
  const MESSAGE = "Too many accounts created. Please try again in an hour.";

  // Proves the 6th sign-up is refused even though its details are new and valid.
  test("blocks the 6th sign-up and creates no account", async () => {
    for (let i = 1; i <= 5; i++) {
      await register(newUser(i)).expect(201);
    }

    expectRateLimited(await register(newUser(6)), MESSAGE);
    expect(await User.countDocuments()).toBe(5);
  });
});

describe("in tests without the opt-in", () => {
  beforeAll(() => {
    process.env.RATE_LIMIT_IN_TESTS = "false";
  });
  afterAll(() => {
    process.env.RATE_LIMIT_IN_TESTS = "true";
  });

  // Proves the other test files can send as many requests as they need.
  test("the limiters are skipped", async () => {
    for (let i = 1; i <= 6; i++) {
      await register(newUser(i)).expect(201);
    }
  });
});
