// Prints what is stored in MongoDB (synthetic data only) as evidence for the submission.
// Usage: npm run db
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

try {
  await connectDB();
  const goals = await StudyGoal.find().sort({ createdAt: 1 }).lean();
  const plans = await StudyPlan.find().sort({ createdAt: 1 }).lean();
  console.log(`=== Database "${mongoose.connection.name}": ${goals.length} StudyGoal, ${plans.length} StudyPlan`);
  console.log("\nStudyGoal documents:");
  for (const g of goals) {
    console.log(`  ${g._id}  ${g.subject.padEnd(26)} deadline ${g.deadline.toISOString().slice(0, 10)}  ${g.hoursPerDay} h/day  updatedAt ${g.updatedAt.toISOString()}`);
  }
  console.log("\nStudyPlan documents:");
  for (const p of plans) {
    console.log(`  ${p._id}  goalId ${p.goalId}  source ${p.source}  previewId ${p.previewId ?? "-"}  ${p.generatedPlan.length} chars  "${p.title}"`);
  }
} catch (error) {
  console.error("Database read failed:", error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>"));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
