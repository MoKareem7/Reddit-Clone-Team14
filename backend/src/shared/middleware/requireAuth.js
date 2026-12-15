import mongoose from "mongoose";

import User from "../../modules/users/user.model.js";

import {
    verifyToken,
    getTokenFromRequest
} from "../utils/token.js";

import { AppError } from "../utils/AppError.js";


export async function requireAuth(req, res, next) {

    const token = getTokenFromRequest(req);

    // Check whether a token exists
    if (!token) {
        throw new AppError(401, "You need to log in first");
    }


    // Verify the token
    let payload;

    try {

        payload = verifyToken(token);

    } catch (error) {

        if ([
            "JsonWebTokenError",
            "TokenExpiredError",
            "NotBeforeError"
        ].includes(error.name)) {

            throw new AppError(
                401,
                "Invalid or expired session"
            );
        }

        throw error;
    }


    // Validate the token payload and user ID
    if (
        !payload ||
        !mongoose.isObjectIdOrHexString(payload.userId)
    ) {

        throw new AppError(
            401,
            "Your session has expired, please log in again"
        );
    }


    // Retrieve the authenticated user
    const user = await User.findById(payload.userId);

    if (!user) {

        throw new AppError(
            401,
            "Your session has expired, please log in again"
        );
    }


    // Attach the authenticated user to the request
    req.user = user;

    next();
}