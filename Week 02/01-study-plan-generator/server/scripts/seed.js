// Adds synthetic study goals for testing. Only touches this project's own database
// (MONGO_DB_NAME, default "w2-study-pilot") and removes its old goals and plans first.
// Usage: npm run seed
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

const today = new Date();
const dayOffset = (n) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + n, 12));

const goals = [
  // The brief's example: React, deadline in four days, 1.5 h/day, Beginner -> 5 days, 7.5 h.
  { subject: "React", topics: ["Hooks", "Routing", "Redux"], deadline: dayOffset(4), hoursPerDay: 1.5, proficiency: "Beginner" },
  { subject: "JavaScript revision", topics: ["Closures", "Promises"], deadline: dayOffset(0), hoursPerDay: 2, proficiency: "Intermediate" },
  { subject: "Node.js APIs", topics: ["Express", "Middleware"], deadline: dayOffset(6), hoursPerDay: 1, proficiency: "Beginner" },
  { subject: "Old exam (past deadline)", topics: ["Algebra"], deadline: dayOffset(-1), hoursPerDay: 1, proficiency: "Beginner" },
  { subject: "Long course (40 days)", topics: ["Data structures"], deadline: dayOffset(39), hoursPerDay: 1, proficiency: "Advanced" },
];

try {
  await connectDB();
  await StudyPlan.deleteMany({});
  await StudyGoal.deleteMany({});
  await StudyPlan.init();
  const created = await StudyGoal.insertMany(goals);
  for (const g of created) console.log(`seeded goal ${g._id}  ${g.subject}  deadline ${g.deadline.toISOString().slice(0, 10)}  ${g.hoursPerDay} h/day`);
} catch (error) {
  console.error("Seeding failed:", error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "<MONGO_URI>"));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
