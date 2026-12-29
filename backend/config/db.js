
import mongoose from "mongoose";
import * as dotenv from "dotenv";

dotenv.config();
const uri = process.env.MONGO_URI;
const connectDB = async () => {
  try {
    await mongoose.connect(String(uri));
    console.log("MongoDB Connected Successfully!");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    throw error;
  }
};

export default connectDB;
