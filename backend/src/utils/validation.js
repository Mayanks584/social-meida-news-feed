import mongoose from "mongoose";
import { ApiError } from "./apierror.js";

/**
 * Validates that a value is a valid MongoDB ObjectId string/instance.
 * Throws a 400 ApiError when invalid.
 */
export function assertValidObjectId(id, label = "ID") {
  const isHexString = typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
  const isObjectIdInstance = id instanceof mongoose.Types.ObjectId;
  if (!id || (!isHexString && !isObjectIdInstance)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

/**
 * Parses positive integer pagination parameters with safe bounds.
 */
export function parsePagination(query = {}, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.isNaN(rawLimit) ? defaultLimit : rawLimit)
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
