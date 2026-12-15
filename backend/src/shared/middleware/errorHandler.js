// ==================== SHARED IMPORTS ====================

import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";


// ==================== SHARED ERROR CODES ====================

const ERROR_CODES = {
    400: "VALIDATION_ERROR",
    401: "UNAUTHENTICATED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    429: "RATE_LIMITED",
    500: "INTERNAL_ERROR",
    502: "AI_UNAVAILABLE",
    503: "AI_UNAVAILABLE"
};


// ==================== SHARED ERROR RESPONSE ====================

function send(res, status, message, details) {

    let list;

    if (Array.isArray(details)) {

        list = details;

    } else if (details?.field) {

        list = [{
            field: details.field,
            message: details.message || message
        }];

    } else if (details) {

        list = [details];
    }

    const response = {
        error: {
            code: ERROR_CODES[status] || "REQUEST_ERROR",
            message
        }
    };

    if (status < 500 && list?.length) {
        response.error.details = list;
    }

    return res.status(status).json(response);
}


// ==================== NOT FOUND MIDDLEWARE ====================

export function notFound(req, res) {

    return send(
        res,
        404,
        `Route not found: ${req.method} ${req.originalUrl}`
    );
}


// ==================== GLOBAL ERROR HANDLER ====================

export function errorHandler(err, req, res, next) {

    // Prevent sending another response
    if (res.headersSent) {
        return next(err);
    }


    // ==================== APPLICATION ERRORS ====================

    if (err instanceof AppError) {

        if (err.status === 500) {

            console.error(err);

            return send(res, 500, "Internal server error");
        }

        return send(
            res,
            err.status,
            err.message,
            err.details
        );
    }


    // ==================== AUTHENTICATION ERRORS ====================

    if (
        err.name === "JsonWebTokenError" ||
        err.name === "TokenExpiredError" ||
        err.name === "NotBeforeError"
    ) {

        return send(
            res,
            401,
            "Your session is invalid or expired"
        );
    }


    // ==================== MONGOOSE VALIDATION ====================

    if (
        err instanceof mongoose.Error.ValidationError
    ) {

        const details = Object.values(err.errors).map(e => ({
            field: e.path,
            message: e.message
        }));

        return send(
            res,
            400,
            details[0]?.message || "Invalid input",
            details
        );
    }


    // ==================== INVALID OBJECT ID ====================

    if (
        err instanceof mongoose.Error.CastError
    ) {

        return send(
            res,
            400,
            `Invalid ${err.path}`
        );
    }


    // ==================== DUPLICATE KEY ERROR ====================

    if (err.code === 11000) {

        const field =
            Object.keys(err.keyPattern || {})[0] || "value";

        return send(
            res,
            409,
            `That ${field} is already taken`,
            { field }
        );
    }


    // ==================== INVALID JSON ====================

    if (err.type === "entity.parse.failed") {

        return send(
            res,
            400,
            "Invalid JSON request body"
        );
    }


    // ==================== FEED ERRORS ====================

    const status = err.statusCode ?? err.status;

    if (status === 400 || status === 404) {

        return send(
            res,
            status,
            err.message
        );
    }


    // ==================== UNEXPECTED ERRORS ====================

    console.error(err);

    return send(
        res,
        500,
        "Internal server error"
    );
}