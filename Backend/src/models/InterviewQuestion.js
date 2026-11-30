const mongoose = require("mongoose");

const interviewQuestionSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewCategory", required: [true, "Category is required"] },
    question: { type: String, required: [true, "Question is required"], unique: true, trim: true },
    answer: { type: String, required: [true, "Answer is required"] },
    difficulty: {
      type: String,
      enum: { values: ["Easy", "Medium", "Hard"], message: "Difficulty must be Easy, Medium or Hard" },
      default: "Easy",
    },
  },
  { timestamps: true }
);
interviewQuestionSchema.index({ category: 1, difficulty: 1 });

module.exports = mongoose.model("InterviewQuestion", interviewQuestionSchema);
