import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    // What the AI wrote. Never changed after creation.
    draftFeedback: { type: String, required: true, maxlength: 20000 },
    // What the instructor approved (may be edited). Empty until approval.
    finalFeedback: { type: String, maxlength: 20000 },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true }
);

// At most ONE approved review per submission, enforced by the database itself.
schema.index(
  { submissionId: 1 },
  { name: "one_approved_review_per_submission", unique: true, partialFilterExpression: { status: "approved" } }
);

export default mongoose.model("Review", schema);
