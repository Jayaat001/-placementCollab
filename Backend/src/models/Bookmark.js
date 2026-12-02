const mongoose = require("mongoose");

const RESOURCE_TYPES = ["dsa", "interview", "learning", "placement", "job"];

const bookmarkSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resourceType: { type: String, enum: RESOURCE_TYPES, required: true },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);
bookmarkSchema.index({ user: 1, resourceType: 1, resourceId: 1 }, { unique: true });

const Bookmark = mongoose.model("Bookmark", bookmarkSchema);
Bookmark.RESOURCE_TYPES = RESOURCE_TYPES;
module.exports = Bookmark;
