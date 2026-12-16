import mongoose from "mongoose";

/**
 * One document per message. conversationId is a plain string reference to Conversation._id;
 * MongoDB does not enforce it like a SQL foreign key.
 */
const schema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true, versionKey: false }
);

// History is read per conversation in time order; _id breaks ties when timestamps are equal.
schema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.model("Message", schema);
