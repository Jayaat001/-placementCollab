const mongoose = require("mongoose");

const CATEGORIES = ["aptitude", "reasoning", "verbal", "technical"];
const CATEGORY_ORDER = CATEGORIES; // display order used by summaries

const questionSchema = new mongoose.Schema({
  question: { type: String, required: [true, "Question text is required"], trim: true },
  options: {
    type: [String],
    validate: { validator: (v) => Array.isArray(v) && v.length >= 2 && v.length <= 6, message: "Each question needs 2-6 options" },
  },
  answerIndex: {
    type: Number,
    required: [true, "answerIndex is required"],
    validate: {
      validator: function (v) {
        return Number.isInteger(v) && v >= 0 && v < (this.options || []).length;
      },
      message: "answerIndex must point to one of the options",
    },
  },
  explanation: { type: String, default: "" },
});

const practiceSetSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Title is required"], unique: true, trim: true },
    slug: { type: String, required: [true, "Slug is required"], unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: `Category must be one of: ${CATEGORIES.join(", ")}` },
      required: [true, "Category is required"],
    },
    difficulty: {
      type: String,
      enum: { values: ["Easy", "Medium", "Hard"], message: "Difficulty must be Easy, Medium or Hard" },
      default: "Medium",
    },
    durationMinutes: { type: Number, default: 15, min: [1, "Duration must be at least 1 minute"] },
    description: { type: String, default: "" },
    order: { type: Number, default: 0 },
    questions: {
      type: [questionSchema],
      validate: { validator: (v) => Array.isArray(v) && v.length >= 1, message: "At least one question is required" },
    },
  },
  { timestamps: true }
);
practiceSetSchema.index({ category: 1, order: 1 });

const PracticeSet = mongoose.model("PracticeSet", practiceSetSchema);
PracticeSet.CATEGORIES = CATEGORIES;
PracticeSet.CATEGORY_ORDER = CATEGORY_ORDER;
module.exports = PracticeSet;
