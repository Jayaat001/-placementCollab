const Job = require("../models/Job");
const { ok, paginated, fail, ApiError, parsePagination } = require("../utils/response");
const { idOr404, searchRegex, escapeRegex } = require("../utils/helpers");
const { JOB_STATUSES, statusFilter, decorateJobs } = require("../utils/jobs");

const SORTS = {
  deadline: { deadline: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  ctc: { ctcLpa: -1, deadline: 1, _id: 1 },
};

const oneOf = (value, allowed, field) => {
  if (!allowed.includes(value)) throw new ApiError(400, `Invalid ${field}`, { [field]: `Must be one of: ${allowed.join(", ")}` });
  return value;
};

// GET /api/jobs?q=&type=&workMode=&location=&status=&sort=&page=&limit=
exports.listJobs = async (req, res) => {
  const { q, type, workMode, location } = req.query;
  const status = oneOf(req.query.status || "open", JOB_STATUSES, "status");
  const sort = oneOf(req.query.sort || "deadline", Object.keys(SORTS), "sort");
  const { page, limit, skip } = parsePagination(req.query);
  const now = new Date();

  const filter = { ...statusFilter(status, now) };
  if (type) filter.type = oneOf(type, Job.TYPES, "type");
  if (workMode) filter.workMode = oneOf(workMode, Job.WORK_MODES, "workMode");
  if (location && String(location).trim()) filter.location = new RegExp(`^${escapeRegex(String(location).trim())}$`, "i");
  if (q && String(q).trim()) {
    const rx = searchRegex(q);
    filter.$or = [{ company: rx }, { title: rx }, { skills: rx }];
  }

  const [total, jobs] = await Promise.all([
    Job.countDocuments(filter),
    Job.find(filter).sort(SORTS[sort]).skip(skip).limit(limit).lean(),
  ]);
  return paginated(res, await decorateJobs(jobs, req.user, now), { total, page, limit });
};

// GET /api/jobs/filters
exports.getFilters = async (req, res) => {
  const [types, workModes, locations] = await Promise.all([Job.distinct("type"), Job.distinct("workMode"), Job.distinct("location")]);
  const byKnownOrder = (known) => (a, b) => known.indexOf(a) - known.indexOf(b);
  return ok(res, {
    types: types.sort(byKnownOrder(Job.TYPES)),
    workModes: workModes.sort(byKnownOrder(Job.WORK_MODES)),
    locations: locations.filter(Boolean).sort((a, b) => a.localeCompare(b)),
  });
};

// GET /api/jobs/:id
exports.getJob = async (req, res) => {
  const job = await Job.findById(idOr404(req.params.id, "Job")).lean();
  if (!job) return fail(res, 404, "Job not found");
  const now = new Date();
  const similarDocs = await Job.find({ _id: { $ne: job._id }, type: job.type, deadline: { $gte: now } })
    .sort({ deadline: 1, _id: 1 })
    .limit(3)
    .lean();
  const [decorated, ...similar] = await decorateJobs([job, ...similarDocs], req.user, now);
  return ok(res, { ...decorated, similar });
};
