const mongoose = require("mongoose");

const STATUSES = ["Saved", "Applied", "Interview", "Selected", "Rejected"];

const placementApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "PlacementResource", required: true },
    applicationStatus: { type: String, enum: STATUSES, default: "Saved" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);
placementApplicationSchema.index({ user: 1, resource: 1 }, { unique: true });

const PlacementApplication = mongoose.model("PlacementApplication", placementApplicationSchema);
PlacementApplication.STATUSES = STATUSES;
module.exports = PlacementApplication;
