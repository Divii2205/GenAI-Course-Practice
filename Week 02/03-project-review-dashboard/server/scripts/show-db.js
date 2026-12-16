// Prints what is stored in MongoDB (synthetic data only) as evidence for the submission.
// Usage: npm run db
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB, hideUri } from "../config/db.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";

const short = (text, n = 60) => (text && text.length > n ? text.slice(0, n - 1) + "…" : text ?? "-").replace(/\s+/g, " ");

try {
  await connectDB();
  const [rubrics, subs, reviews] = await Promise.all([
    Rubric.find().lean(),
    Submission.find().sort({ createdAt: 1 }).lean(),
    Review.find().sort({ createdAt: 1 }).lean(),
  ]);
  console.log(`=== Database "${mongoose.connection.name}": ${rubrics.length} Rubric, ${subs.length} Submission, ${reviews.length} Review`);
  console.log("\nRubric:");
  for (const r of rubrics) console.log(`  ${r._id}  ${r.title}  criteria: ${r.criteria.map((c) => c.name).join(", ")}`);
  console.log("\nSubmission:");
  for (const s of subs) console.log(`  ${s._id}  rubricId ${s.rubricId}  status ${s.status.padEnd(8)}  ${s.projectName}`);
  console.log("\nReview:");
  for (const r of reviews) {
    console.log(`  ${r._id}  submissionId ${r.submissionId}  status ${r.status.padEnd(8)}  draft "${short(r.draftFeedback, 40)}"  final "${short(r.finalFeedback, 40)}"`);
  }
} catch (error) {
  console.error("Database read failed:", hideUri(error.message));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
