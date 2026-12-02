const mongoose = require("mongoose");

const TYPES = ["Full-time", "Internship", "Internship + PPO"];
const WORK_MODES = ["On-site", "Remote", "Hybrid"];

const jobSchema = new mongoose.Schema(
  {
    company: { type: String, required: [true, "Company is required"], trim: true },
    title: { type: String, required: [true, "Title is required"], trim: true },
    type: {
      type: String,
      enum: { values: TYPES, message: `Type must be one of: ${TYPES.join(", ")}` },
      required: [true, "Type is required"],
    },
    location: { type: String, required: [true, "Location is required"], trim: true },
    workMode: {
      type: String,
      enum: { values: WORK_MODES, message: `Work mode must be one of: ${WORK_MODES.join(", ")}` },
      required: [true, "Work mode is required"],
    },
    ctc: { type: String, default: "", trim: true },
    ctcLpa: { type: Number, default: 0, min: [0, "CTC cannot be negative"] },
    openings: { type: Number, default: 1, min: [0, "Openings cannot be negative"] },
    eligibility: {
      branches: { type: [String], default: [] },
      minCgpa: { type: Number, default: 0, min: [0, "Minimum CGPA must be 0-10"], max: [10, "Minimum CGPA must be 0-10"] },
      batches: { type: [Number], default: [] },
    },
    skills: { type: [String], default: [] },
    description: { type: String, default: "" },
    responsibilities: { type: [String], default: [] },
    rounds: { type: [String], default: [] },
    deadline: { type: Date, required: [true, "Deadline is required"] },
    driveDate: { type: Date, default: null },
    isSample: { type: Boolean, default: true },
  },
  { timestamps: true }
);
jobSchema.index({ company: 1, title: 1 }, { unique: true });
jobSchema.index({ deadline: 1 });

const Job = mongoose.model("Job", jobSchema);
Job.TYPES = TYPES;
Job.WORK_MODES = WORK_MODES;
module.exports = Job;
