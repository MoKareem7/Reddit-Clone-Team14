import { AppError } from "../utils/AppError.js";

import { requireAuth } from "./requireAuth.js";
import { optionalAuth } from "./optionalAuth.js";


// ==================== SHARED ERROR HANDLING ====================

export function fail(status, message) {
    throw new AppError(status, message);
}


// ==================== OBJECT ID VALIDATION ====================

export function validId(id) {
    return (
        typeof id === "string" &&
        /^[a-f0-9]{24}$/i.test(id)
    );
}

export function checkId(req, res, next) {

    if (!validId(req.params.id)) {
        fail(400, "Invalid ObjectId");
    }

    next();
}


// ==================== AUTHENTICATION ====================

export function authenticate(req, res, next) {

    // Guests can read comments
    if (req.method === "GET" || req.method === "HEAD") {
        return optionalAuth(req, res, next);
    }

    // Creating, editing, deleting and voting require login
    return requireAuth(req, res, (error) => {

        if (error) {
            return next(error);
        }

        // Preserve Team 3's origin check for cookie-based writes
        const clientOrigin =
            process.env.CLIENT_URL || "http://localhost:5173";

        if (
            req.cookies?.token &&
            req.get("origin") !== clientOrigin
        ) {
            return next(
                new AppError(403, "Untrusted request origin")
            );
        }

        next();
    });
}