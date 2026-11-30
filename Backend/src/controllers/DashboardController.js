const DSAQuestion = require("../models/DSAQuestion");
const DSAProgress = require("../models/DSAProgress");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewProgress = require("../models/InterviewProgress");
const LearningTopic = require("../models/LearningTopic");
const LearningProgress = require("../models/LearningProgress");
const Resume = require("../models/Resume");
const StudentProfile = require("../models/StudentProfile");
const PlacementResource = require("../models/PlacementResource");
const PlacementApplication = require("../models/PlacementApplication");
const Activity = require("../models/Activity");
const Bookmark = require("../models/Bookmark");
const { ok } = require("../utils/response");
const { pct } = require("../utils/helpers");
const { readinessScore } = require("../utils/resume");
const { STUDY_TYPES } = require("../utils/activity");
const { DAY_NAMES, dayKey, lastNDays } = require("../utils/dates");
const { resolveBookmarks } = require("./BookmarkController");
const { pathsWithProgress } = require("./LearningController");

// Counts only progress rows whose question/topic still exists
const countExisting = async (ProgressModel, filter, refField, RefModel) => {
  const ids = await ProgressModel.distinct(refField, filter);
  return ids.length ? RefModel.countDocuments({ _id: { $in: ids } }) : 0;
};

const learningTotals = async (userId) => {
  const [total, completed] = await Promise.all([
    LearningTopic.countDocuments(),
    countExisting(LearningProgress, { user: userId, completed: true }, "topic", LearningTopic),
  ]);
  return { completed, total };
};

// Rule-based suggestions, in priority order, max 4
const buildNextSteps = ({ resumeCompletion, profile, dsa, interview, learning, placement }) => {
  const steps = [];
  if (resumeCompletion === 0) steps.push({ label: "Build your resume", link: "/student/resume" });
  else if (resumeCompletion < 100) steps.push({ label: "Complete your resume", link: "/student/resume" });
  if (!profile || !profile.college || !(profile.skills || []).length) {
    steps.push({ label: "Complete your profile", link: "/student/profile" });
  }
  if (dsa.total > 0 && dsa.solved < dsa.total) {
    steps.push({ label: dsa.solved === 0 ? "Solve your first DSA problem" : "Keep solving DSA problems", link: "/student/dsa" });
  }
  if (interview.total > 0 && interview.completed < interview.total) {
    steps.push({ label: "Practice interview questions", link: "/student/interview" });
  }
  if (learning.total > 0 && learning.completed < learning.total) {
    steps.push({ label: learning.completed === 0 ? "Start a learning path" : "Continue your learning path", link: "/student/learning" });
  }
  if (placement.tracked === 0) steps.push({ label: "Track a placement opportunity", link: "/student/placement" });
  return steps.slice(0, 4);
};

// GET /api/dashboard/student
exports.studentDashboard = async (req, res) => {
  const userId = req.user._id;
  const days = lastNDays(7);

  const [dsaTotal, dsaSolved, ivTotal, ivDone, learning, resumes, profile, apps, weeklyRows, recent] = await Promise.all([
    DSAQuestion.countDocuments(),
    countExisting(DSAProgress, { user: userId, status: "Solved" }, "question", DSAQuestion),
    InterviewQuestion.countDocuments(),
    countExisting(InterviewProgress, { user: userId, completed: true }, "question", InterviewQuestion),
    learningTotals(userId),
    Resume.find({ user: userId }, "completion").lean(),
    StudentProfile.findOne({ user: userId }).lean(),
    PlacementApplication.aggregate([{ $match: { user: userId } }, { $group: { _id: "$applicationStatus", n: { $sum: 1 } } }]),
    Activity.aggregate([
      { $match: { user: userId, activityType: { $in: STUDY_TYPES }, timestamp: { $gte: days[0] } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } }, count: { $sum: 1 } } },
    ]),
    Activity.find({ user: userId, activityType: { $ne: "login" } }).sort({ timestamp: -1, _id: -1 }).limit(10).lean(),
  ]);

  const dsa = { solved: dsaSolved, total: dsaTotal };
  const interview = { completed: ivDone, total: ivTotal };
  const resumeCompletion = resumes.reduce((max, r) => Math.max(max, r.completion || 0), 0);

  const byStatus = Object.fromEntries(PlacementApplication.STATUSES.map((s) => [s, 0]));
  for (const row of apps) if (row._id in byStatus) byStatus[row._id] = row.n;
  const placement = { tracked: Object.values(byStatus).reduce((a, b) => a + b, 0), byStatus };

  const readiness = readinessScore({
    dsaPct: pct(dsa.solved, dsa.total),
    interviewPct: pct(interview.completed, interview.total),
    resumePct: resumeCompletion,
    learningPct: pct(learning.completed, learning.total),
  });

  const weeklyMap = new Map(weeklyRows.map((r) => [r._id, r.count]));
  const weeklyActivity = days.map((d) => ({ date: dayKey(d), day: DAY_NAMES[d.getUTCDay()], count: weeklyMap.get(dayKey(d)) || 0 }));

  const recentActivity = recent.map((a) => ({ _id: a._id, activityType: a.activityType, meta: a.meta || {}, timestamp: a.timestamp }));

  return ok(res, {
    dsa,
    interview,
    learning,
    resumeCompletion,
    placement,
    readiness,
    weeklyActivity,
    recentActivity,
    nextSteps: buildNextSteps({ resumeCompletion, profile, dsa, interview, learning, placement }),
  });
};

// Picks one resource per category first so the featured list is varied
const pickFeatured = (resources, n) => {
  const seen = new Set();
  const first = [];
  const rest = [];
  for (const r of resources) {
    if (!seen.has(r.category)) {
      seen.add(r.category);
      first.push(r);
    } else rest.push(r);
  }
  return [...first, ...rest].slice(0, n);
};

// GET /api/dashboard/user
exports.userDashboard = async (req, res) => {
  const userId = req.user._id;
  const [resources, paths, savedCount, bookmarks, learning] = await Promise.all([
    PlacementResource.find().sort({ createdAt: 1, _id: 1 }).lean(),
    pathsWithProgress(req.user),
    Bookmark.countDocuments({ user: userId }),
    Bookmark.find({ user: userId }).sort({ createdAt: -1, _id: -1 }).limit(5).lean(),
    learningTotals(userId),
  ]);

  // In-progress paths first, then untouched ones, finished ones last
  const rank = (p) => (p.completedTopics > 0 && p.completedTopics < p.totalTopics ? 0 : p.completedTopics === 0 ? 1 : 2);
  const recommendedPaths = [...paths].sort((a, b) => rank(a) - rank(b) || (a.order ?? 0) - (b.order ?? 0)).slice(0, 3);

  return ok(res, {
    featuredResources: pickFeatured(resources, 4),
    recommendedPaths,
    savedCount,
    recentBookmarks: await resolveBookmarks(bookmarks),
    learning,
  });
};
