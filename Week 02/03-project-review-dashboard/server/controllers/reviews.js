import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewRequest } from "../prompts/reviewer.prompt.js";
import { askModel } from "../services/llm.service.js";
import { HttpError, sendError, db, requireId, requireText } from "../utils/http.js";

/**
 * Review handlers. The AI only WRITES A DRAFT. Changing state (approving, marking the
 * submission reviewed) is application logic, done here in JavaScript and MongoDB.
 */
export function createReviewHandlers({ llm }) {
  async function generateDraft(req, res) {
    try {
      const submissionId = requireId(req.params.id, "submission id");
      const submission = await db(() => Submission.findById(submissionId).lean(), "reading the submission");
      if (!submission) throw new HttpError(404, "Submission not found.");
      const rubric = await db(() => Rubric.findById(submission.rubricId).lean(), "reading the rubric");
      if (!rubric) throw new HttpError(404, "The submission's rubric was not found.");

      let draftFeedback;
      try {
        draftFeedback = await askModel(llm, REVIEWER_SYSTEM_PROMPT, buildReviewRequest(rubric, submission));
      } catch (error) {
        console.error("[ai] draft review failed:", error.message);
        throw new HttpError(502, "The AI service could not write a draft. Please try again.");
      }
      if (!draftFeedback) throw new HttpError(502, "The AI service returned an empty draft. Please try again.");

      // Always a NEW draft (bonus: drafts can be compared); an approved review is never overwritten.
      const review = await db(() => Review.create({ submissionId, draftFeedback, status: "draft" }), "saving the draft");
      console.log(`[reviews] saved draft ${review._id} for submission ${submissionId} (not approved)`);
      return res.status(201).json(review);
    } catch (error) {
      return sendError(res, error, "reviews");
    }
  }

  async function listForSubmission(req, res) {
    try {
      const submissionId = requireId(req.params.id, "submission id");
      if (!(await db(() => Submission.exists({ _id: submissionId }), "reading the submission"))) throw new HttpError(404, "Submission not found.");
      const reviews = await db(() => Review.find({ submissionId }).sort({ createdAt: 1, _id: 1 }).lean(), "listing reviews");
      return res.json(reviews);
    } catch (error) {
      return sendError(res, error, "reviews");
    }
  }

  async function approve(req, res) {
    try {
      const id = requireId(req.params.id, "review id");
      const finalFeedback = requireText(req.body?.finalFeedback, "finalFeedback", 20000);

      const review = await db(() => Review.findById(id).lean(), "reading the review");
      if (!review) throw new HttpError(404, "Review not found.");
      if (review.status === "approved") throw new HttpError(409, "This review is already approved.");
      const other = await db(() => Review.exists({ submissionId: review.submissionId, status: "approved" }), "checking approvals");
      if (other) throw new HttpError(409, "This submission already has an approved review.");

      let updated;
      try {
        // Only matches while still a draft, so two clicks cannot both approve it.
        updated = await Review.findOneAndUpdate(
          { _id: id, status: "draft" },
          { $set: { status: "approved", finalFeedback, approvedAt: new Date() } },
          { new: true }
        ).lean();
      } catch (error) {
        if (error?.code === 11000) throw new HttpError(409, "This submission already has an approved review.");
        throw error;
      }
      if (!updated) throw new HttpError(409, "This review is already approved.");

      await db(() => Submission.updateOne({ _id: review.submissionId }, { $set: { status: "reviewed" } }), "updating the submission");
      console.log(`[reviews] approved ${id}; submission ${review.submissionId} marked reviewed`);
      return res.status(200).json(updated);
    } catch (error) {
      return sendError(res, error, "reviews");
    }
  }

  return { generateDraft, listForSubmission, approve };
}
