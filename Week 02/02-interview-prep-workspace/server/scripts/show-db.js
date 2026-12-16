// Prints what is stored in MongoDB (synthetic data only) as evidence for the submission.
// Usage: npm run db
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB, hideUri } from "../config/db.js";
import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";

const short = (text, n = 70) => (text.length > n ? text.slice(0, n - 1) + "…" : text).replace(/\s+/g, " ");

try {
  await connectDB();
  const [profiles, sets, reviews] = await Promise.all([
    InterviewProfile.find().sort({ createdAt: 1 }).lean(),
    PracticeSet.find().sort({ createdAt: 1 }).lean(),
    AnswerReview.find().sort({ createdAt: 1 }).lean(),
  ]);
  console.log(`=== Database "${mongoose.connection.name}": ${profiles.length} InterviewProfile, ${sets.length} PracticeSet, ${reviews.length} AnswerReview`);
  console.log("\nInterviewProfile:");
  for (const p of profiles) console.log(`  ${p._id}  ${p.role} (${p.experienceLevel})  topics: ${p.topics.join(", ")}`);
  console.log("\nPracticeSet:");
  for (const s of sets) console.log(`  ${s._id}  profileId ${s.profileId}  ${s.questionCount} question(s)  "${short(s.questionsText)}"`);
  console.log("\nAnswerReview:");
  for (const r of reviews) console.log(`  ${r._id}  profileId ${r.profileId}  ${r.rubric}  Q: "${short(r.question, 40)}"  feedback: "${short(r.feedback, 50)}"`);
} catch (error) {
  console.error("Database read failed:", hideUri(error.message));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
