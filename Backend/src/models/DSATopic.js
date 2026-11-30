const mongoose = require("mongoose");

const dsaTopicSchema = new mongoose.Schema(
  {
    topicName: { type: String, required: [true, "Topic name is required"], unique: true, trim: true },
    slug: { type: String, required: [true, "Slug is required"], unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DSATopic", dsaTopicSchema);
