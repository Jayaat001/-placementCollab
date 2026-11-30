const mongoose = require("mongoose");

const learningTopicSchema = new mongoose.Schema(
  {
    path: { type: mongoose.Schema.Types.ObjectId, ref: "LearningPath", required: [true, "Path is required"] },
    title: { type: String, required: [true, "Title is required"], trim: true },
    notes: { type: String, default: "" },
    exercises: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
learningTopicSchema.index({ path: 1, title: 1 }, { unique: true });
learningTopicSchema.index({ path: 1, order: 1 });

module.exports = mongoose.model("LearningTopic", learningTopicSchema);
