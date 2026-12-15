import { rateLimit } from "express-rate-limit";

// Tests send many requests from one IP, so limits are off in tests unless a test asks for them.
// Read on every request, not when the file is imported, so .env and tests can set these late.
function skipInTests() {
  return process.env.NODE_ENV === "test" && process.env.RATE_LIMIT_IN_TESTS !== "true";
}

// Both limiters share these settings; each one adds its own window, limit and message.
function createLimiter({ message, ...options }) {
  return rateLimit({
    ...options,
    standardHeaders: "draft-7", // send the standard RateLimit headers (and Retry-After when blocked)
    legacyHeaders: false,       // don't send the old X-RateLimit-* headers
    skip: skipInTests,          // true = don't count or block this request
    // What a blocked request gets back, in the same shape as our other errors
    handler: (req, res) => {
      res.status(429).json({ error: { code: "RATE_LIMITED", message } });
    },
  });
}

// Slows down password guessing
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,     // 15 minutes
  limit: 10,                    // 10 failed attempts per IP in that window
  skipSuccessfulRequests: true, // a successful login doesn't count
  message: "Too many login attempts. Please try again in 15 minutes.",
});

// Slows down mass account creation
export const registerLimiter = createLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5,                 // 5 sign-up requests per IP in that window
  message: "Too many accounts created. Please try again in an hour.",
});
