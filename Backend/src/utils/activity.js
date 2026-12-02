const Activity = require("../models/Activity");

const MODULE_BY_TYPE = {
  dsa_solved: "DSA",
  interview_completed: "Interview",
  resume_saved: "Resume",
  learning_completed: "Learning",
  placement_updated: "Placement",
  practice_completed: "Practice",
  application_updated: "Placement", // v3
};
// Everything counted in admin analytics (module engagement / daily activity)
const ENGAGEMENT_TYPES = Object.keys(MODULE_BY_TYPE);
// The student's own study actions (student weekly activity). A recruiter's
// application_updated is logged for the student but is not something they did.
const STUDY_TYPES = ENGAGEMENT_TYPES.filter((t) => t !== "application_updated");
// Distinct analytics modules, in first-seen order
const MODULES = [...new Set(Object.values(MODULE_BY_TYPE))];

// Activity logging must never break the request that triggered it
const logActivity = async (user, activityType, meta = {}) => {
  try {
    await Activity.create({ user, activityType, meta, timestamp: new Date() });
  } catch (err) {
    if (process.env.NODE_ENV !== "test") console.error("Activity log failed:", err.message);
  }
};

module.exports = { logActivity, MODULE_BY_TYPE, STUDY_TYPES, ENGAGEMENT_TYPES, MODULES };
