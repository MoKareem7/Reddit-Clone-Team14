import { AppError } from "../utils/AppError.js";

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

export function errorHandler(err, req, res, next) {

    if (res.headersSent) {
        return next(err);
    }

    let status = 500;
    let message = "Internal server error";

    // Expected application errors
    if (err instanceof AppError) {
        status = err.status;
        message = err.message;
    }

    // Mongoose validation errors
    else if (
        err.name === "ValidationError" ||
        err.name === "CastError"
    ) {
        status = 400;
        message = "Invalid input";
    }

    // MongoDB duplicate key error
    else if (err.code === 11000) {
        status = 409;
        message = "Resource already exists";
    }

    // JWT errors
    else if (
        err.name === "JsonWebTokenError" ||
        err.name === "TokenExpiredError" ||
        err.name === "NotBeforeError"
    ) {
        status = 401;
        message = "Your session is invalid or expired";
    }

    // Invalid JSON request body
    else if (err.type === "entity.parse.failed") {
        status = 400;
        message = "Invalid JSON request body";
    }

    if (status === 500) {
        console.error(err);
        message = "Internal server error";
    }

    const response = {
        error: {
            code: ERROR_CODES[status] || "REQUEST_ERROR",
            message: message
        }
    };

    if (
        status < 500 &&
        err instanceof AppError &&
        err.details
    ) {
        response.error.details = Array.isArray(err.details)
            ? err.details
            : [err.details];
    }

    res.status(status).json(response);
}