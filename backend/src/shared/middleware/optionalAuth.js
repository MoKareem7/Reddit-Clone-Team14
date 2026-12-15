import { getTokenFromRequest } from "../utils/token.js";
import { requireAuth } from "./requireAuth.js";
import { AppError } from "../utils/AppError.js";

export async function optionalAuth(req, res, next) {

    const token = getTokenFromRequest(req);

    if (!token) {

        // Reject supplied but malformed credentials
        if (
            req.headers.authorization !== undefined ||
            req.cookies?.token !== undefined
        ) {
            throw new AppError(401, "Invalid token");
        }

        // Allow anonymous access
        req.user = null;

        return next();
    }

    // Authenticate if a token was provided
    return requireAuth(req, res, next);
}