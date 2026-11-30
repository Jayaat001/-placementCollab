const mongoose = require("mongoose");

const CATEGORIES = ["aptitude", "reasoning", "verbal", "technical", "hr", "company", "experience", "roadmap"];

const placementResourceSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: [true, "Company name is required"], trim: true },
    role: { type: String, required: [true, "Role is required"], trim: true },
    description: { type: String, default: "" },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: `Category must be one of: ${CATEGORIES.join(", ")}` },
      required: [true, "Category is required"],
    },
    isSample: { type: Boolean, default: true },
  },
  { timestamps: true }
);
placementResourceSchema.index({ companyName: 1, role: 1 }, { unique: true });
placementResourceSchema.index({ category: 1 });

const PlacementResource = mongoose.model("PlacementResource", placementResourceSchema);
PlacementResource.CATEGORIES = CATEGORIES;
module.exports = PlacementResource;
