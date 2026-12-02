// Shared Job helpers: derived status and per-user decoration (used by jobs, dashboards, admin).
const PlacementApplication = require("../models/PlacementApplication");
const Bookmark = require("../models/Bookmark");

const JOB_STATUSES = ["open", "closed", "all"];

// open = deadline is now or later
const jobStatus = (job, now = new Date()) => (new Date(job.deadline).getTime() >= now.getTime() ? "open" : "closed");

const statusFilter = (status, now = new Date()) => {
  if (status === "open") return { deadline: { $gte: now } };
  if (status === "closed") return { deadline: { $lt: now } };
  return {};
};

// Map jobId -> number of tracker rows (all users)
const applicantCounts = async (ids) => {
  if (!ids.length) return new Map();
  const rows = await PlacementApplication.aggregate([{ $match: { job: { $in: ids } } }, { $group: { _id: "$job", n: { $sum: 1 } } }]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
};

/**
 * Adds `status`, `applicantCount`, `application` and `bookmarked` to lean jobs.
 * `application` is only resolved for students, `bookmarked` for students/users.
 */
const decorateJobs = async (jobs, user, now = new Date()) => {
  const list = jobs.filter(Boolean);
  const ids = list.map((j) => j._id);
  const role = user?.role;
  const [counts, apps, bookmarks] = await Promise.all([
    applicantCounts(ids),
    role === "student" && ids.length ? PlacementApplication.find({ user: user._id, job: { $in: ids } }, "job applicationStatus currentRound").lean() : [],
    (role === "student" || role === "user") && ids.length
      ? Bookmark.find({ user: user._id, resourceType: "job", resourceId: { $in: ids } }, "resourceId").lean()
      : [],
  ]);
  const appByJob = new Map(
    apps.map((a) => [String(a.job), { _id: a._id, applicationStatus: a.applicationStatus, currentRound: Number.isInteger(a.currentRound) ? a.currentRound : null }])
  );
  const bookmarked = new Set(bookmarks.map((b) => String(b.resourceId)));
  return list.map((j) => ({
    ...j,
    driveDate: j.driveDate ?? null,
    status: jobStatus(j, now),
    applicantCount: counts.get(String(j._id)) || 0,
    application: appByJob.get(String(j._id)) || null,
    bookmarked: bookmarked.has(String(j._id)),
  }));
};

module.exports = { JOB_STATUSES, jobStatus, statusFilter, applicantCounts, decorateJobs };
