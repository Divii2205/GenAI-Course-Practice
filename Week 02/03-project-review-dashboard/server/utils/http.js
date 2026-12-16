import mongoose from "mongoose";

/** An error that already knows its HTTP status. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function sendError(res, error, tag = "api") {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error?.name === "ValidationError") return res.status(400).json({ error: error.message });
  console.error(`[${tag}] Unexpected error:`, error?.name, error?.message);
  return res.status(500).json({ error: "Server error. Please try again." });
}

/** Runs a database call and turns any failure into a clear 500. */
export async function db(work, what = "database operation") {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error?.name === "ValidationError") throw new HttpError(400, error.message);
    console.error(`[db] ${what} failed:`, error?.message);
    throw new HttpError(500, `Database error during ${what}.`);
  }
}

export function requireId(value, name = "id") {
  if (typeof value !== "string" || !mongoose.isValidObjectId(value)) throw new HttpError(400, `A valid ${name} is required.`);
  return value;
}

export function requireText(value, name, max) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${name} must be non-empty text.`);
  if (value.trim().length > max) throw new HttpError(400, `${name} must be at most ${max} characters.`);
  return value.trim();
}
