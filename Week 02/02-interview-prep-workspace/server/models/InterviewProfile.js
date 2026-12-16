import mongoose from "mongoose";

export const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: EXPERIENCE_LEVELS },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0 && v.length <= 20 && v.every((t) => t.length > 0),
        message: "topics must be a non-empty list (at most 20) of non-empty strings",
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model("InterviewProfile", schema);
