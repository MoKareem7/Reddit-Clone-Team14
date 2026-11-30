import { AppError } from "../utils/AppError.js";

const WINDOW_MS = 60 * 1000;

const MAX_USER_REQUESTS = 3;

const MAX_GLOBAL_REQUESTS = 15;

const userRequests = new Map();

let globalRequests = 0;

let windowStart = Date.now();


export function aiRateLimiter(req, res, next) {

    const userId = String(req.user._id);

    const now = Date.now();

    // 1. Reset counters if the time window has expired
    if (now - windowStart >= WINDOW_MS) {

        userRequests.clear();

        globalRequests = 0;

        windowStart = now;
    }

    // 2. Get the user's current request count
    const count = userRequests.get(userId) || 0;

    // 3. Check whether a limit has been reached
    if (
        count >= MAX_USER_REQUESTS ||
        globalRequests >= MAX_GLOBAL_REQUESTS
    ) {

        const retryAfter = Math.ceil(
            (WINDOW_MS - (now - windowStart)) / 1000
        );

        res.setHeader("Retry-After", retryAfter);

        throw new AppError(
            429,
            "AI request limit reached. Please try again later"
        );
    }

    // 4. Increment the counters
    userRequests.set(userId, count + 1);

    globalRequests++;

    // 5. Continue to the controller
    next();
}