const mongoose = require("mongoose");

const learningProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "LearningTopic", required: true },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
learningProgressSchema.index({ user: 1, topic: 1 }, { unique: true });

module.exports = mongoose.model("LearningProgress", learningProgressSchema);
