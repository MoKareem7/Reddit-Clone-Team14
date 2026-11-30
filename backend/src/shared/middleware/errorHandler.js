import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

// HTTP status → error code from the API contract
const CODES = {
  400: "VALIDATION_ERROR",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  429: "RATE_LIMITED",
  500: "INTERNAL_ERROR",
  502: "AI_UNAVAILABLE",
  503: "AI_UNAVAILABLE",
};

// Sends one error in the contract format.
// details can be { field: "username" } or [{ field, message }] → always sent as an array
function send(res, status, message, details) {
  let list;
  if (Array.isArray(details)) list = details;
  else if (details?.field) list = [{ field: details.field, message }];

  res.status(status).json({
    error: {
      code: CODES[status] || "INTERNAL_ERROR",
      message,
      ...(list && { details: list }),
    },
  });
}

// URL that matches no route
export function notFound(req, res) {
  send(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

// Must be the LAST app.use() in app.js. Needs all 4 parameters so Express knows it's the error handler.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Errors we threw on purpose: new AppError(409, "...", { field: "username" })
  if (err instanceof AppError) {
    return send(res, err.status, err.message, err.details);
  }

  // Fake, edited or expired token
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return send(res, 401, "Your session has expired, please log in again");
  }

  // Model rules failed (bio too long, bad username...)
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return send(res, 400, details[0].message, details);
  }

  // Invalid id in the URL, e.g. /api/communities/123
  if (err instanceof mongoose.Error.CastError) {
    return send(res, 400, `Invalid ${err.path}`);
  }

  // Unique index: duplicate username / email (e.g. two sign-ups at the same moment)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return send(res, 409, `That ${field} is already taken`, { field });
  }

  // Broken JSON in the request body
  if (err.type === "entity.parse.failed") {
    return send(res, 400, "Invalid JSON body");
  }

  // Anything unexpected: full details in the terminal only, never sent to users
  console.error(err);
  send(res, 500, "Something went wrong");
}