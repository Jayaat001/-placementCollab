const PlacementResource = require("../models/PlacementResource");
const PlacementApplication = require("../models/PlacementApplication");
const Job = require("../models/Job");
const { ok, fail } = require("../utils/response");
const { isValidId, idOr404 } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");
const { jobStatus } = require("../utils/jobs");
const workflow = require("../utils/applicationWorkflow");
const { shapeTimeline, recruiterUpdates } = require("../utils/applications");

const { CATEGORIES } = PlacementResource;
const { STATUSES } = PlacementApplication;
const LEGACY_ACTION_STATUS = { save: "Saved", apply: "Applied", withdraw: "Withdrawn" };

const validateUpdate = (body, actions) => {
  const errors = {};
  if (body.applicationStatus !== undefined && !STATUSES.includes(body.applicationStatus)) {
    errors.applicationStatus = `Must be one of: ${STATUSES.join(", ")}`;
  }
  if (body.action !== undefined && !actions.includes(body.action)) {
    errors.action = `Must be one of: ${actions.join(", ")}`;
  }
  if (body.notes !== undefined && body.notes !== null && typeof body.notes !== "string") {
    errors.notes = "Notes must be text";
  }
  return errors;
};

const populated = (id) => PlacementApplication.findById(id).populate("job").populate("resource").lean();

// The tracker's `job` is the Job document plus its derived `status` (no per-user decoration)
const shape = (a) => ({
  _id: a._id,
  job: a.job ? { ...a.job, driveDate: a.job.driveDate ?? null, status: jobStatus(a.job) } : null,
  resource: a.resource || null,
  applicationStatus: a.applicationStatus,
  currentRound: Number.isInteger(a.currentRound) ? a.currentRound : null,
  notes: a.notes || "",
  timeline: shapeTimeline(a.timeline),
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});

// What an application is "for", used in activity meta
const describe = (a) => (a.job ? { companyName: a.job.company, role: a.job.title, jobId: a.job._id } : { companyName: a.resource?.companyName, role: a.resource?.role });

const studentEntry = (status) => ({ status, at: new Date(), by: "student" });

const failWith = (res, result) => fail(res, 400, result.error, result.field ? { [result.field]: result.error } : undefined);

// GET /api/placement/resources?category=
exports.listResources = async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category) {
    if (!CATEGORIES.includes(category)) {
      return fail(res, 400, "Invalid category", { category: `Must be one of: ${CATEGORIES.join(", ")}` });
    }
    filter.category = category;
  }
  const resources = await PlacementResource.find(filter).sort({ category: 1, companyName: 1, role: 1 }).lean();
  return ok(res, resources);
};

// GET /api/placement/applications
exports.listApplications = async (req, res) => {
  const apps = await PlacementApplication.find({ user: req.user._id })
    .sort({ createdAt: -1, _id: -1 })
    .populate("job")
    .populate("resource")
    .lean();
  // Deleting a job/resource cascades, but guard against dangling refs anyway
  return ok(res, apps.filter((a) => a.job || a.resource).map(shape));
};

// POST /api/placement/applications  { jobId | resourceId, applicationStatus?, notes? }
exports.createApplication = async (req, res) => {
  const body = req.body || {};
  const errors = validateUpdate(body, workflow.CREATE_ACTIONS);
  const hasJob = body.jobId !== undefined && body.jobId !== null && body.jobId !== "";
  const hasResource = body.resourceId !== undefined && body.resourceId !== null && body.resourceId !== "";
  if (hasJob && hasResource) {
    errors.jobId = "Send either jobId or resourceId, not both";
  } else if (hasJob) {
    if (!isValidId(String(body.jobId))) errors.jobId = "A valid jobId is required";
  } else if (hasResource) {
    if (!isValidId(String(body.resourceId))) errors.resourceId = "A valid resourceId is required";
  } else {
    errors.jobId = "A valid jobId is required";
    errors.resourceId = "A valid resourceId is required";
  }
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const ref = {};
  let status;
  if (hasJob) {
    // v3: `action` (save|apply); the legacy applicationStatus "Saved"|"Applied" is an alias
    let action = body.action;
    if (action === undefined && body.applicationStatus !== undefined) {
      action = { Saved: "save", Applied: "apply" }[body.applicationStatus];
      if (!action) return fail(res, 400, workflow.MSG.recruiterOnly, { applicationStatus: workflow.MSG.recruiterOnly });
    }
    const job = await Job.findById(body.jobId).lean();
    if (!job) return fail(res, 404, "Job not found");
    const result = workflow.studentCreate(action || "save", { jobOpen: jobStatus(job) === "open" });
    if (!result.ok) return failWith(res, result);
    status = result.status;
    ref.job = job._id;
  } else {
    const resource = await PlacementResource.findById(body.resourceId).lean();
    if (!resource) return fail(res, 404, "Placement resource not found");
    ref.resource = resource._id;
    // Legacy rows stay free-form (an action maps onto its status)
    status = body.applicationStatus || LEGACY_ACTION_STATUS[body.action] || "Saved";
  }

  if (await PlacementApplication.exists({ user: req.user._id, ...ref })) {
    return fail(res, 409, "You are already tracking this opportunity");
  }
  let app;
  try {
    app = await PlacementApplication.create({
      user: req.user._id,
      ...ref,
      applicationStatus: status,
      notes: body.notes || "",
      timeline: [studentEntry(status)],
    });
  } catch (err) {
    // Lost a race against a concurrent request for the same job/resource
    if (err.code === 11000) return fail(res, 409, "You are already tracking this opportunity");
    throw err;
  }
  return ok(res, shape(await populated(app._id)), { status: 201, message: "Added to tracker" });
};

// PATCH /api/placement/applications/:id  { action?: "apply"|"withdraw", applicationStatus? (alias), notes? }
exports.updateApplication = async (req, res) => {
  const body = req.body || {};
  const errors = validateUpdate(body, workflow.UPDATE_ACTIONS);
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const app = await PlacementApplication.findOne({ _id: idOr404(req.params.id, "Application"), user: req.user._id });
  if (!app) return fail(res, 404, "Application not found");

  const previousStatus = app.applicationStatus;
  let next = null;
  if (app.job) {
    // v3 job rows: the status only moves through student actions
    let action = body.action;
    if (action === undefined && body.applicationStatus !== undefined) {
      const alias = workflow.studentStatusAlias(previousStatus, body.applicationStatus);
      if (!alias.ok) return failWith(res, alias);
      action = alias.action; // undefined for a no-op (same status again)
    }
    if (action !== undefined) {
      const job = await Job.findById(app.job, "deadline").lean();
      const result = workflow.studentAction(previousStatus, action, { jobOpen: !!job && jobStatus(job) === "open" });
      if (!result.ok) return failWith(res, result);
      next = result.status;
    }
  } else {
    // Legacy resource rows keep the v2 free-form behaviour
    const requested = body.applicationStatus ?? LEGACY_ACTION_STATUS[body.action];
    if (requested !== undefined && requested !== previousStatus) next = requested;
  }

  if (next) {
    app.applicationStatus = next;
    app.timeline.push(studentEntry(next));
  }
  if (body.notes !== undefined) app.notes = body.notes || "";
  await app.save();

  const full = await populated(app._id);
  await logActivity(req.user._id, "placement_updated", {
    applicationId: app._id,
    ...describe(full),
    from: previousStatus,
    to: app.applicationStatus,
  });
  return ok(res, shape(full), { message: "Application updated" });
};

// DELETE /api/placement/applications/:id
// v3: job rows can only be removed while Saved or Withdrawn (legacy rows: always)
exports.deleteApplication = async (req, res) => {
  const app = await PlacementApplication.findOne({ _id: idOr404(req.params.id, "Application"), user: req.user._id }, "job applicationStatus").lean();
  if (!app) return fail(res, 404, "Application not found");
  if (app.job && !workflow.canRemove(app.applicationStatus)) return fail(res, 400, workflow.MSG.removeFirst);
  await PlacementApplication.deleteOne({ _id: app._id, user: req.user._id });
  return ok(res, null, { message: "Removed from tracker" });
};

// GET /api/placement/updates?limit=20  (recruiter-made timeline entries, newest first)
exports.listUpdates = async (req, res) => {
  let limit = parseInt(req.query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 20;
  if (limit > 100) limit = 100;
  return ok(res, await recruiterUpdates(req.user._id, limit));
};
