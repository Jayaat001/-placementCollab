const mongoose = require("mongoose");

const learningPathSchema = new mongoose.Schema(
  {
    language: { type: String, required: [true, "Language is required"], unique: true, trim: true },
    slug: { type: String, required: [true, "Slug is required"], unique: true, lowercase: true, trim: true },
    overview: { type: String, default: "" },
    roadmap: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LearningPath", learningPathSchema);
