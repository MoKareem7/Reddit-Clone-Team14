import { getTokenFromRequest } from "../utils/token.js";
import { requireAuth } from "./requireAuth.js";

// Anonymous visitors can browse; supplied credentials must still be valid.
export async function optionalAuth(req, res, next) {
  if (getTokenFromRequest(req) || req.headers.authorization !== undefined || req.cookies?.token !== undefined) {
    return requireAuth(req, res, next);
  }
  next();
}
