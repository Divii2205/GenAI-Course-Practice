import InterviewProfile, { EXPERIENCE_LEVELS } from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import { HttpError, sendError, db, requireId, requireText } from "../utils/http.js";

function readProfile(body) {
  const role = requireText(body?.role, "role", 100);
  const experienceLevel = body?.experienceLevel;
  if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
    throw new HttpError(400, `experienceLevel must be one of: ${EXPERIENCE_LEVELS.join(", ")}.`);
  }
  const topics = body?.topics;
  if (!Array.isArray(topics) || topics.length === 0 || topics.length > 20) {
    throw new HttpError(400, "topics must be a non-empty list (at most 20 items).");
  }
  const clean = topics.map((t, i) => requireText(t, `topics[${i}]`, 60));
  return { role, experienceLevel, topics: [...new Set(clean)] };
}

export async function createProfile(req, res) {
  try {
    const data = readProfile(req.body); // validate first, outside the database call
    const profile = await db(() => InterviewProfile.create(data), "creating the profile");
    return res.status(201).json(profile);
  } catch (error) {
    return sendError(res, error, "profiles");
  }
}

export async function listProfiles(req, res) {
  try {
    return res.json(await db(() => InterviewProfile.find().sort({ createdAt: -1 }).lean(), "listing profiles"));
  } catch (error) {
    return sendError(res, error, "profiles");
  }
}

/** Loads a saved profile or throws 400 (bad id) / 404 (missing). */
export async function loadProfile(id) {
  requireId(id, "profileId");
  const profile = await db(() => InterviewProfile.findById(id).lean(), "reading the profile");
  if (!profile) throw new HttpError(404, "Interview profile not found.");
  return profile;
}

export async function listReviews(req, res) {
  try {
    await loadProfile(req.params.id);
    const reviews = await db(() => AnswerReview.find({ profileId: req.params.id }).sort({ createdAt: -1, _id: -1 }).lean(), "listing reviews");
    return res.json(reviews);
  } catch (error) {
    return sendError(res, error, "profiles");
  }
}
