// Adds synthetic interview profiles. Only touches this project's own database
// (MONGO_DB_NAME, default "w2-interview-prep") and clears its old records first.
// Usage: npm run seed
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB, hideUri } from "../config/db.js";
import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";

const profiles = [
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["JavaScript", "React"] },
  { role: "Frontend Developer", experienceLevel: "Advanced", topics: ["JavaScript", "React"] },
];

try {
  await connectDB();
  await Promise.all([AnswerReview.deleteMany({}), PracticeSet.deleteMany({}), InterviewProfile.deleteMany({})]);
  for (const p of await InterviewProfile.insertMany(profiles)) {
    console.log(`seeded profile ${p._id}  ${p.role} (${p.experienceLevel})  ${p.topics.join(", ")}`);
  }
} catch (error) {
  console.error("Seeding failed:", hideUri(error.message));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
