import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true, index: true },
    projectName: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 3000 },
    codeExcerpt: { type: String, default: "", maxlength: 8000 },
    // pending -> reviewed (only when an instructor approves a review)
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("Submission", schema);
