const mongoose = require("mongoose");

// v3: a student's saved code for one DSA question in one language (nothing is graded server-side)
const LANGUAGES = ["javascript", "python", "java", "cpp"];
const MAX_CODE_LENGTH = 50000;

const codeDraftSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "DSAQuestion", required: true },
    language: { type: String, enum: LANGUAGES, required: true },
    code: { type: String, default: "", maxlength: MAX_CODE_LENGTH },
  },
  { timestamps: true }
);
codeDraftSchema.index({ user: 1, question: 1, language: 1 }, { unique: true });

const CodeDraft = mongoose.model("CodeDraft", codeDraftSchema);
CodeDraft.LANGUAGES = LANGUAGES;
CodeDraft.MAX_CODE_LENGTH = MAX_CODE_LENGTH;
module.exports = CodeDraft;
