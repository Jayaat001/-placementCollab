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
const Job = require("../models/Job");
const PracticeSet = require("../models/PracticeSet");
const PracticeAttempt = require("../models/PracticeAttempt");
const { ok } = require("../utils/response");
const { pct } = require("../utils/helpers");
const { readinessScore } = require("../utils/resume");
const { STUDY_TYPES } = require("../utils/activity");
const { DAY_NAMES, dayKey, lastNDays } = require("../utils/dates");
const { resolveBookmarks } = require("./BookmarkController");
const { pathsWithProgress } = require("./LearningController");
const { decorateJobs } = require("../utils/jobs");
const { recruiterUpdates } = require("../utils/applications");

const DAY_MS = 24 * 60 * 60 * 1000;
const APPLY_SOON_DAYS = 7; // "Apply to X — closes in N days" for Saved jobs closing within a week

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

// Assessment-style rounds are prepared for with practice tests, the rest with interview prep
const prepLink = (name) => (/assessment|test|aptitude|mcq|quiz|coding|take-home/i.test(name || "") ? "/student/practice" : "/student/interview");

/**
 * v3: steps that come from the student's job applications, most urgent first:
 *   - "Prepare for <roundName> at <company>" for Interview (current round) and Shortlisted (first round) rows
 *   - "Apply to <company> — closes in N days" for Saved rows whose open job closes within a week
 */
const applicationSteps = (jobApps, now = new Date()) => {
  const prepare = [];
  const apply = [];
  for (const a of jobApps) {
    const job = a.job;
    if (!job) continue;
    if (a.applicationStatus === "Interview" || a.applicationStatus === "Shortlisted") {
      const idx = a.applicationStatus === "Interview" && Number.isInteger(a.currentRound) ? a.currentRound : 0;
      const roundName = (job.rounds || [])[idx] || (a.applicationStatus === "Interview" ? "your interview" : "the selection process");
      prepare.push({ order: a.applicationStatus === "Interview" ? 0 : 1, at: a.updatedAt, step: { label: `Prepare for ${roundName} at ${job.company}`, link: prepLink(roundName) } });
    } else if (a.applicationStatus === "Saved") {
      const msLeft = new Date(job.deadline).getTime() - now.getTime();
      if (msLeft >= 0 && msLeft <= APPLY_SOON_DAYS * DAY_MS) {
        const days = Math.ceil(msLeft / DAY_MS);
        const when = days <= 0 ? "closes today" : `closes in ${days} day${days === 1 ? "" : "s"}`;
        apply.push({ msLeft, step: { label: `Apply to ${job.company} — ${when}`, link: `/student/jobs/${job._id}` } });
      }
    }
  }
  prepare.sort((x, y) => x.order - y.order || new Date(y.at) - new Date(x.at));
  apply.sort((x, y) => x.msLeft - y.msLeft);
  // At most 2 of each so the general study steps still show up
  return [...prepare.slice(0, 2).map((p) => p.step), ...apply.slice(0, 2).map((p) => p.step)];
};

// Rule-based suggestions, in priority order, max 4
const buildNextSteps = ({ resumeCompletion, profile, dsa, interview, learning, placement, practice, openJobs, practiceSets, appSteps = [] }) => {
  const steps = [...appSteps];
  if (resumeCompletion === 0) steps.push({ label: "Build your resume", link: "/student/resume" });
  else if (resumeCompletion < 100) steps.push({ label: "Complete your resume", link: "/student/resume" });
  if (!profile || !profile.college || !(profile.skills || []).length) {
    steps.push({ label: "Complete your profile", link: "/student/profile" });
  }
  if (dsa.total > 0 && dsa.solved < dsa.total) {
    steps.push({ label: dsa.solved === 0 ? "Solve your first DSA problem" : "Keep solving DSA problems", link: "/student/dsa" });
  }
  if (placement.tracked === 0 && openJobs > 0) steps.push({ label: "Apply to an open placement drive", link: "/student/jobs" });
  if (practice.attempts === 0 && practiceSets > 0) steps.push({ label: "Take a timed practice test", link: "/student/practice" });
  if (interview.total > 0 && interview.completed < interview.total) {
    steps.push({ label: "Practice interview questions", link: "/student/interview" });
  }
  if (learning.total > 0 && learning.completed < learning.total) {
    steps.push({ label: learning.completed === 0 ? "Start a learning path" : "Continue your learning path", link: "/student/learning" });
  }
  if (placement.tracked === 0 && openJobs === 0) steps.push({ label: "Track a placement opportunity", link: "/student/placement" });
  return steps.slice(0, 4);
};

// GET /api/dashboard/student
exports.studentDashboard = async (req, res) => {
  const userId = req.user._id;
  const days = lastNDays(7);
  const now = new Date();

  const [practiceRows, practiceSets, openJobs, upcoming] = await Promise.all([
    PracticeAttempt.aggregate([{ $match: { user: userId } }, { $group: { _id: null, attempts: { $sum: 1 }, avg: { $avg: "$percent" } } }]),
    PracticeSet.countDocuments(),
    Job.countDocuments({ deadline: { $gte: now } }),
    Job.find({ deadline: { $gte: now } }).sort({ deadline: 1, _id: 1 }).limit(4).lean(),
  ]);
  const practice = { attempts: practiceRows[0]?.attempts || 0, avgPercent: Math.round(practiceRows[0]?.avg || 0) };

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

  // v3: application-aware next steps and the latest recruiter updates
  const [jobApps, recentUpdates] = await Promise.all([
    PlacementApplication.find(
      { user: userId, job: { $type: "objectId" }, applicationStatus: { $in: ["Saved", "Shortlisted", "Interview"] } },
      "job applicationStatus currentRound updatedAt"
    )
      .populate("job", "_id company rounds deadline")
      .lean(),
    recruiterUpdates(userId, 5),
  ]);
  const appSteps = applicationSteps(jobApps, now);

  return ok(res, {
    dsa,
    interview,
    learning,
    resumeCompletion,
    placement,
    readiness,
    weeklyActivity,
    recentActivity,
    practice,
    upcomingDeadlines: await decorateJobs(upcoming, req.user, now),
    recentUpdates,
    nextSteps: buildNextSteps({ resumeCompletion, profile, dsa, interview, learning, placement, practice, openJobs, practiceSets, appSteps }),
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

exports.applicationSteps = applicationSteps;

// GET /api/dashboard/user
exports.userDashboard = async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const [resources, paths, savedCount, bookmarks, learning, latest] = await Promise.all([
    PlacementResource.find().sort({ createdAt: 1, _id: 1 }).lean(),
    pathsWithProgress(req.user),
    Bookmark.countDocuments({ user: userId }),
    Bookmark.find({ user: userId }).sort({ createdAt: -1, _id: -1 }).limit(5).lean(),
    learningTotals(userId),
    Job.find({ deadline: { $gte: now } }).sort({ createdAt: -1, _id: -1 }).limit(4).lean(),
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
    latestJobs: await decorateJobs(latest, req.user, now),
  });
};
