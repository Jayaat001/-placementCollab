// Shared shaping for v3 job applications (student tracker, updates feed, admin pipeline).
const PlacementApplication = require("../models/PlacementApplication");
const { defaultBy } = require("./applicationWorkflow");
const { jobStatus } = require("./jobs");

// One timeline entry. `by` falls back to the migration rule for rows the seed has not migrated yet.
const shapeTimelineEntry = (t) => {
  const out = { status: t.status, at: t.at, by: t.by || defaultBy(t.status) };
  if (t.round !== undefined && t.round !== null) out.round = t.round;
  if (t.roundName) out.roundName = t.roundName;
  if (t.message) out.message = t.message;
  return out;
};

const shapeTimeline = (timeline) => (timeline || []).map(shapeTimelineEntry);

const roundName = (job, round) => (Number.isInteger(round) && job?.rounds?.[round]) || null;

// A recruiter timeline entry (round info is recorded for Interview, and for Rejected when a round was reached)
const recruiterEntry = ({ status, round, job, message, at = new Date() }) => {
  const entry = { status, at, by: "recruiter" };
  if ((status === "Interview" || status === "Rejected") && Number.isInteger(round)) {
    entry.round = round;
    const name = roundName(job, round);
    if (name) entry.roundName = name;
  }
  if (message) entry.message = message;
  return entry;
};

/**
 * Recruiter-made timeline entries across a student's job applications, newest first.
 * Shape: { applicationId, job: { _id, company, title }, status, at, round, roundName, message }
 */
const recruiterUpdates = async (userId, limit = 20) => {
  const apps = await PlacementApplication.find({ user: userId, job: { $type: "objectId" } }, "job timeline")
    .populate("job", "_id company title")
    .lean();
  const items = [];
  for (const a of apps) {
    if (!a.job) continue;
    for (const t of a.timeline || []) {
      if ((t.by || defaultBy(t.status)) !== "recruiter") continue;
      items.push({
        applicationId: a._id,
        job: { _id: a.job._id, company: a.job.company, title: a.job.title },
        status: t.status,
        at: t.at,
        round: Number.isInteger(t.round) ? t.round : null,
        roundName: t.roundName || null,
        message: t.message || null,
      });
    }
  }
  items.sort((x, y) => new Date(y.at) - new Date(x.at) || String(y.applicationId).localeCompare(String(x.applicationId)));
  return items.slice(0, limit);
};

// AdminApplication { _id, user, job: { _id, company, title, rounds, deadline, status }, applicationStatus,
//                    currentRound, timeline, appliedAt, updatedAt }
const toAdminApplication = (a, now = new Date()) => {
  const applied = (a.timeline || []).find((t) => t.status === "Applied");
  return {
    _id: a._id,
    user: a.user ? { _id: a.user._id, name: a.user.name, email: a.user.email } : null,
    job: a.job
      ? { _id: a.job._id, company: a.job.company, title: a.job.title, rounds: a.job.rounds || [], deadline: a.job.deadline, status: jobStatus(a.job, now) }
      : null,
    applicationStatus: a.applicationStatus,
    currentRound: Number.isInteger(a.currentRound) ? a.currentRound : null,
    timeline: shapeTimeline(a.timeline),
    appliedAt: applied ? applied.at : null,
    updatedAt: a.updatedAt,
  };
};

const ADMIN_JOB_FIELDS = "_id company title rounds deadline";
const ADMIN_USER_FIELDS = "_id name email";

module.exports = {
  shapeTimelineEntry,
  shapeTimeline,
  roundName,
  recruiterEntry,
  recruiterUpdates,
  toAdminApplication,
  ADMIN_JOB_FIELDS,
  ADMIN_USER_FIELDS,
};
