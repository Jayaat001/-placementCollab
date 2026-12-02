const mongoose = require("mongoose");

const ACTIVITY_TYPES = [
  "register",
  "login",
  "dsa_solved",
  "interview_completed",
  "learning_completed",
  "resume_saved",
  "placement_updated",
  "practice_completed",
  "application_updated", // v3: logged for the student when a recruiter changes their status
];

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    activityType: { type: String, enum: ACTIVITY_TYPES, required: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true, minimize: false }
);
activitySchema.index({ user: 1, timestamp: -1 });
activitySchema.index({ timestamp: -1 });

const Activity = mongoose.model("Activity", activitySchema);
Activity.ACTIVITY_TYPES = ACTIVITY_TYPES;
module.exports = Activity;
