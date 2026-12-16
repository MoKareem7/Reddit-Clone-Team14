import { AppError } from "./AppError.js";

export function parsePagination({ page = 1, limit = 10 } = {}) {
  if (![page, limit].every(value =>
    (typeof value === "number" || typeof value === "string") &&
    /^[0-9]+$/.test(String(value)) && Number.isSafeInteger(Number(value))
  )) {
    throw new AppError(400, "Invalid pagination");
  }

  page = Number(page);
  limit = Number(limit);
  const skip = (page - 1) * limit;
  if (page < 1 || limit < 1 || limit > 50 || !Number.isSafeInteger(skip)) {
    throw new AppError(400, "Invalid pagination");
  }
  return { page, limit, skip };
}

export function paginationResult(page, limit, totalItems) {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}
