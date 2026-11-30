const mongoose = require("mongoose");

const dsaProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "DSAQuestion", required: true },
    status: { type: String, enum: ["Not Started", "Attempted", "Solved"], default: "Not Started" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
dsaProgressSchema.index({ user: 1, question: 1 }, { unique: true });

module.exports = mongoose.model("DSAProgress", dsaProgressSchema);
