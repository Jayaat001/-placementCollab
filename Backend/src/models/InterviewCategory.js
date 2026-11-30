const mongoose = require("mongoose");

const interviewCategorySchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: [true, "Category name is required"], unique: true, trim: true },
    slug: { type: String, required: [true, "Slug is required"], unique: true, lowercase: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewCategory", interviewCategorySchema);
