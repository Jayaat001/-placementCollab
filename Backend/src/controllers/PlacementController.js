const PlacementResource = require("../models/PlacementResource");
const PlacementApplication = require("../models/PlacementApplication");
const { ok, fail } = require("../utils/response");
const { isValidId, idOr404 } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");

const { CATEGORIES } = PlacementResource;
const { STATUSES } = PlacementApplication;

const validateUpdate = (body) => {
  const errors = {};
  if (body.applicationStatus !== undefined && !STATUSES.includes(body.applicationStatus)) {
    errors.applicationStatus = `Must be one of: ${STATUSES.join(", ")}`;
  }
  if (body.notes !== undefined && body.notes !== null && typeof body.notes !== "string") {
    errors.notes = "Notes must be text";
  }
  return errors;
};

const populated = (id) => PlacementApplication.findById(id).populate("resource").lean();

const shape = (a) => ({
  _id: a._id,
  resource: a.resource,
  applicationStatus: a.applicationStatus,
  notes: a.notes || "",
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});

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
    .populate("resource")
    .lean();
  // A resource deleted by an admin cascades, but guard against dangling refs anyway
  return ok(res, apps.filter((a) => a.resource).map(shape));
};

// POST /api/placement/applications
exports.createApplication = async (req, res) => {
  const body = req.body || {};
  const errors = validateUpdate(body);
  if (!isValidId(String(body.resourceId ?? ""))) errors.resourceId = "A valid resourceId is required";
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const resource = await PlacementResource.findById(body.resourceId).lean();
  if (!resource) return fail(res, 404, "Placement resource not found");

  if (await PlacementApplication.exists({ user: req.user._id, resource: resource._id })) {
    return fail(res, 409, "You are already tracking this opportunity");
  }
  const app = await PlacementApplication.create({
    user: req.user._id,
    resource: resource._id,
    applicationStatus: body.applicationStatus || "Saved",
    notes: body.notes || "",
  });
  return ok(res, shape(await populated(app._id)), { status: 201, message: "Added to tracker" });
};

// PATCH /api/placement/applications/:id
exports.updateApplication = async (req, res) => {
  const body = req.body || {};
  const errors = validateUpdate(body);
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const app = await PlacementApplication.findOne({ _id: idOr404(req.params.id, "Application"), user: req.user._id });
  if (!app) return fail(res, 404, "Application not found");

  const previousStatus = app.applicationStatus;
  if (body.applicationStatus !== undefined) app.applicationStatus = body.applicationStatus;
  if (body.notes !== undefined) app.notes = body.notes || "";
  await app.save();

  const full = await populated(app._id);
  await logActivity(req.user._id, "placement_updated", {
    applicationId: app._id,
    companyName: full.resource?.companyName,
    role: full.resource?.role,
    from: previousStatus,
    to: app.applicationStatus,
  });
  return ok(res, shape(full), { message: "Application updated" });
};

// DELETE /api/placement/applications/:id
exports.deleteApplication = async (req, res) => {
  const deleted = await PlacementApplication.findOneAndDelete({ _id: idOr404(req.params.id, "Application"), user: req.user._id });
  if (!deleted) return fail(res, 404, "Application not found");
  return ok(res, null, { message: "Removed from tracker" });
};
