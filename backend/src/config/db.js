import mongoose from "mongoose";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Candidate from "../models/Candidate.js";
import { generateCandidateInsights } from "../services/aiService.js";
import { matchCandidateToJob } from "../services/matchingService.js";

let mongoServer;

const jobs = [
  {
    title: "Senior Full Stack Engineer",
    department: "Product Engineering",
    description: "Build React, Node.js, Express and MongoDB applications with strong API design and cloud deployment practices.",
    requiredSkills: ["React", "Node.js", "Express", "MongoDB", "AWS"],
    preferredEducation: "Bachelor",
    minExperienceYears: 5
  },
  {
    title: "AI Product Analyst",
    department: "Data",
    description: "Analyze candidate and product data, use Python, NLP, dashboards and stakeholder communication to improve hiring intelligence.",
    requiredSkills: ["Python", "NLP", "Data Analysis", "Communication"],
    preferredEducation: "Master",
    minExperienceYears: 3
  },
  {
    title: "DevOps Platform Engineer",
    department: "Infrastructure",
    description: "Own CI/CD, Docker, Kubernetes, AWS infrastructure and observability for production services.",
    requiredSkills: ["AWS", "Docker", "Kubernetes", "CI/CD"],
    preferredEducation: "Bachelor",
    minExperienceYears: 4
  }
];

const candidates = [
  {
    name: "Aarav Mehta",
    email: "aarav.mehta@example.com",
    phone: "+91 98765 43210",
    skills: ["React", "Node.js", "Express", "MongoDB", "AWS", "REST API"],
    experienceYears: 6,
    workExperience: ["Senior developer building HR SaaS platforms"],
    education: ["Bachelor of Technology in Computer Science"],
    certifications: ["AWS Certified Developer"],
    projects: ["Built a resume ranking dashboard"],
    resumeText: "React Node.js Express MongoDB AWS REST API Bachelor 6 years HR SaaS resume ranking dashboard"
  },
  {
    name: "Maya Iyer",
    email: "maya.iyer@example.com",
    phone: "+91 91234 56789",
    skills: ["Python", "NLP", "Data Analysis", "SQL", "Communication"],
    experienceYears: 4,
    workExperience: ["Data analyst focused on talent analytics"],
    education: ["Master of Science in Data Analytics"],
    certifications: ["Applied Machine Learning Certificate"],
    projects: ["Designed NLP based job description classifier"],
    resumeText: "Python NLP Data Analysis SQL Communication Master 4 years talent analytics classifier"
  }
];

async function autoSeed() {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log("Database already contains data, skipping auto-seeding");
      return;
    }
    console.log("Database is empty. Auto-seeding demo data...");

    const admin = await User.create({
      name: "Demo Admin",
      email: "admin@smarthr.local",
      password: "Admin123!",
      role: "Admin"
    });

    const createdJobs = await Job.insertMany(jobs.map((job) => ({ ...job, createdBy: admin._id })));

    for (const data of candidates) {
      const candidate = new Candidate({ ...data, uploadedBy: admin._id });
      candidate.analysis = await generateCandidateInsights(candidate);
      candidate.matches = createdJobs.map((job) => matchCandidateToJob(candidate, job)).sort((a, b) => b.score - a.score);
      await candidate.save();
    }

    console.log("Auto-seeded demo data successfully!");
    console.log("Demo credentials: admin@smarthr.local / Admin123!");
  } catch (error) {
    console.error("Auto-seeding failed:", error);
  }
}

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is required");

  mongoose.set("strictQuery", true);

  if (uri.includes("127.0.0.1") || uri.includes("localhost")) {
    try {
      console.log(`Attempting to connect to local MongoDB at ${uri}...`);
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
      console.log("Connected to local MongoDB");
    } catch (error) {
      console.log("Local MongoDB connection failed. Starting MongoMemoryServer as fallback...");
      try {
        const { MongoMemoryServer } = await import("mongodb-memory-server");
        mongoServer = await MongoMemoryServer.create({
          instance: {
            startupTimeoutMS: 120000
          }
        });
        const memoryUri = mongoServer.getUri();
        console.log(`MongoMemoryServer started at ${memoryUri}`);
        await mongoose.disconnect();
        await mongoose.connect(memoryUri);
        console.log("MongoDB connected to in-memory instance");
      } catch (innerError) {
        console.error("Failed to start MongoMemoryServer:", innerError);
        throw innerError;
      }
    }
  } else {
    await mongoose.connect(uri);
    console.log("MongoDB connected to remote instance");
  }

  // Trigger auto-seeding if empty
  await autoSeed();
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

