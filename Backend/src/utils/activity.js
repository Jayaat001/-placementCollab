const Activity = require("../models/Activity");

const MODULE_BY_TYPE = {
  dsa_solved: "DSA",
  interview_completed: "Interview",
  resume_saved: "Resume",
  learning_completed: "Learning",
  placement_updated: "Placement",
};
const STUDY_TYPES = Object.keys(MODULE_BY_TYPE);

// Activity logging must never break the request that triggered it
const logActivity = async (user, activityType, meta = {}) => {
  try {
    await Activity.create({ user, activityType, meta, timestamp: new Date() });
  } catch (err) {
    if (process.env.NODE_ENV !== "test") console.error("Activity log failed:", err.message);
  }
};

module.exports = { logActivity, MODULE_BY_TYPE, STUDY_TYPES };
