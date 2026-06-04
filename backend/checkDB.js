import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import User from "./src/models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

async function checkAdmin() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error("Error: MONGO_URI is not defined in the environment variables.");
      process.exit(1);
    }
    console.log(`Connecting to MongoDB at: ${mongoUri}...`);
    await mongoose.connect(mongoUri);
    
    // Check both emails
    const emailsToCheck = ["admin@smarthr.local", "admin@gmail.com"];
    const users = await User.find({ email: { $in: emailsToCheck } }).select("+password");
    
    if (users.length === 0) {
      console.log("No default admin users found in the database.");
    } else {
      users.forEach(user => {
        console.log("Admin found:", {
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          passwordHash: user.password
        });
      });
    }
    process.exit(0);
  } catch (error) {
    console.error("Database check failed:", error);
    process.exit(1);
  }
}

checkAdmin();
