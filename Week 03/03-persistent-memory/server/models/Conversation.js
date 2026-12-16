import mongoose from "mongoose";

/**
 * One document per conversation. The _id IS the conversation id string sent by the client
 * (it partitions history; it is not a login and proves no ownership).
 */
const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, maxlength: 100 }, // first prompt, set once on insert
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.model("Conversation", schema);
