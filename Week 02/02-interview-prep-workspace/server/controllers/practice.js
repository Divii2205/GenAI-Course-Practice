import PracticeSet from "../models/PracticeSet.js";
import AnswerReview, { RUBRICS } from "../models/AnswerReview.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildQuestionRequest } from "../prompts/interviewer.prompt.js";
import { EVALUATOR_PROMPTS, buildReviewRequest } from "../prompts/evaluator.prompt.js";
import { askModel } from "../services/llm.service.js";
import { HttpError, sendError, db, requireText } from "../utils/http.js";
import { loadProfile } from "./profiles.js";

/** Calls the model and turns failures or empty answers into a 502. Nothing is saved on failure. */
async function ask(llm, systemPrompt, message, what) {
  let text;
  try {
    text = await askModel(llm, systemPrompt, message);
  } catch (error) {
    console.error(`[ai] ${what} failed:`, error.message);
    throw new HttpError(502, `The AI service could not ${what}. Please try again.`);
  }
  if (!text) throw new HttpError(502, `The AI service returned an empty answer while trying to ${what}.`);
  return text;
}

/**
 * Practice handlers. The model is passed in (so tests can use a fake one).
 * Every call gets the SAVED profile from MongoDB; the model itself remembers nothing.
 */
export function createPracticeHandlers({ llm }) {
  async function generate(req, res) {
    try {
      const { profileId, questionCount } = req.body ?? {};
      if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
        throw new HttpError(400, "questionCount must be a whole number from 1 to 10.");
      }
      const profile = await loadProfile(profileId);
      const questionsText = await ask(llm, INTERVIEWER_SYSTEM_PROMPT, buildQuestionRequest(profile, questionCount), "write questions");
      const set = await db(() => PracticeSet.create({ profileId: profile._id, questionCount, questionsText }), "saving the practice set");
      console.log(`[practice] saved ${questionCount} question(s) for profile ${profile._id}`);
      return res.status(201).json(set);
    } catch (error) {
      return sendError(res, error, "practice");
    }
  }

  async function review(req, res) {
    try {
      const { profileId, question, answer, rubric = "conceptual" } = req.body ?? {};
      const q = requireText(question, "question", 1000);
      const a = requireText(answer, "answer", 5000);
      if (!RUBRICS.includes(rubric)) throw new HttpError(400, `rubric must be one of: ${RUBRICS.join(", ")}.`);
      const profile = await loadProfile(profileId);
      const feedback = await ask(llm, EVALUATOR_PROMPTS[rubric], buildReviewRequest(profile, q, a), "review the answer");
      const saved = await db(() => AnswerReview.create({ profileId: profile._id, question: q, answer: a, rubric, feedback }), "saving the review");
      console.log(`[practice] saved ${rubric} review for profile ${profile._id}`);
      return res.status(201).json(saved);
    } catch (error) {
      return sendError(res, error, "practice");
    }
  }

  return { generate, review };
}

/** Extra (not in the brief): practice sets of one profile, newest first, so they survive a refresh. */
export async function listPracticeSets(req, res) {
  try {
    await loadProfile(req.params.id);
    return res.json(await db(() => PracticeSet.find({ profileId: req.params.id }).sort({ createdAt: -1, _id: -1 }).lean(), "listing practice sets"));
  } catch (error) {
    return sendError(res, error, "practice");
  }
}
