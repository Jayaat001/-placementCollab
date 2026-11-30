const mongoose = require("mongoose");

const dsaQuestionSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "DSATopic", required: [true, "Topic is required"] },
    title: { type: String, required: [true, "Title is required"], unique: true, trim: true },
    description: { type: String, required: [true, "Description is required"] },
    difficulty: {
      type: String,
      enum: { values: ["Easy", "Medium", "Hard"], message: "Difficulty must be Easy, Medium or Hard" },
      required: [true, "Difficulty is required"],
    },
    solution: { type: String, default: "" },
    problemLink: { type: String, default: "" },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);
dsaQuestionSchema.index({ topic: 1, difficulty: 1 });

module.exports = mongoose.model("DSAQuestion", dsaQuestionSchema);
