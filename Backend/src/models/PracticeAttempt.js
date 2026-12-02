const mongoose = require("mongoose");

// `review` is a snapshot taken at grading time, so later edits to the set
// never change the result of an attempt that was already submitted.
const reviewSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    question: { type: String, default: "" },
    options: { type: [String], default: [] },
    selectedIndex: { type: Number, default: null },
    answerIndex: { type: Number, required: true },
    correct: { type: Boolean, default: false },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const practiceAttemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Exposed as `set` in API responses (a path named `set` would shadow Document#set)
    practiceSet: { type: mongoose.Schema.Types.ObjectId, ref: "PracticeSet", required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percent: { type: Number, required: true },
    timeTakenSec: { type: Number, default: 0 },
    review: { type: [reviewSchema], default: [] },
  },
  { timestamps: true }
);
practiceAttemptSchema.index({ user: 1, createdAt: -1 });
practiceAttemptSchema.index({ practiceSet: 1 });

module.exports = mongoose.model("PracticeAttempt", practiceAttemptSchema);
