const mongoose = require("mongoose");

const period = { company: String, position: String, description: String, startDate: String, endDate: String };

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "My Resume", trim: true },
    template: {
      type: String,
      enum: { values: ["classic", "modern", "professional"], message: "Template must be classic, modern or professional" },
      default: "classic",
    },
    personalInfo: {
      fullName: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
      linkedIn: { type: String, default: "" },
      github: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },
    summary: { type: String, default: "" },
    education: [
      { degree: String, institution: String, fieldOfStudy: String, startYear: String, endYear: String, grade: String },
    ],
    skills: { type: [String], default: [] },
    projects: [{ title: String, description: String, technologies: [String], projectLink: String }],
    experience: [period],
    internships: [period],
    certifications: [{ name: String, organization: String, issueDate: String, credentialLink: String }],
    achievements: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    completion: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", resumeSchema);
