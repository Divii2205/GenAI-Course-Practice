import mongoose from "mongoose";

/** Connects to MongoDB. Each project uses its own database name so data never mixes. */
export async function connectDB(uri = process.env.MONGO_URI, dbName = process.env.MONGO_DB_NAME || "w2-study-pilot") {
  if (!uri || /USERNAME|PASSWORD|your-/i.test(uri)) throw new Error("Set MONGO_URI in .env");
  await mongoose.connect(uri, { dbName });
  console.log("MongoDB connected:", mongoose.connection.name);
}
