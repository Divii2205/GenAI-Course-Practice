// Prints the stored conversations and messages (synthetic test data only) as evidence.
// Usage: npm run db            (all conversations)
//        npm run db -- <id>    (one conversation's message documents)
import "../config/env.js";
import mongoose from "mongoose";
import { connectDB, hideUri } from "../config/db.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const short = (text, n = 60) => (text.length > n ? text.slice(0, n - 1) + "…" : text).replace(/\s+/g, " ");
const only = process.argv[2];

try {
  await connectDB();
  const [convs, total] = await Promise.all([Conversation.find().sort({ updatedAt: -1 }).lean(), Message.countDocuments()]);
  console.log(`=== Database "${mongoose.connection.name}": ${convs.length} Conversation, ${total} Message`);
  console.log(`Indexes on Message: ${(await Message.collection.indexes()).map((i) => JSON.stringify(i.key)).join("  ")}`);
  console.log("\nConversation documents (latest first):");
  for (const c of convs.filter((c) => !only || c._id === only)) {
    const n = await Message.countDocuments({ conversationId: c._id });
    console.log(`  _id ${c._id}  title "${short(c.title, 50)}"  messages ${n}  updatedAt ${c.updatedAt.toISOString()}`);
  }
  const focus = only ?? convs[0]?._id;
  if (focus) {
    console.log(`\nMessage documents for ${focus} (sorted by createdAt, then _id):`);
    for (const m of await Message.find({ conversationId: focus }).sort({ createdAt: 1, _id: 1 }).lean()) {
      console.log(`  ${m._id}  ${m.createdAt.toISOString()}  ${m.role.padEnd(9)} "${short(m.content)}"`);
    }
  }
} catch (error) {
  console.error("Database read failed:", hideUri(error.message));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
