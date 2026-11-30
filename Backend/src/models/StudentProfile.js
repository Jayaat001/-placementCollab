const mongoose = require("mongoose");

// One profile per account (all roles). The collection name is kept for compatibility.
const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    phone: { type: String, default: "" },
    college: { type: String, default: "" },
    degree: { type: String, default: "" },
    graduationYear: { type: Number, default: null },
    skills: { type: [String], default: [] },
    careerInterests: { type: [String], default: [] },
    linkedIn: { type: String, default: "" },
    github: { type: String, default: "" },
    about: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentProfile", studentProfileSchema);
