const bcrypt = require("bcryptjs");
const User = require("../models/User");
const DSATopic = require("../models/DSATopic");
const DSAQuestion = require("../models/DSAQuestion");
const DSAProgress = require("../models/DSAProgress");
const InterviewCategory = require("../models/InterviewCategory");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewProgress = require("../models/InterviewProgress");
const LearningPath = require("../models/LearningPath");
const LearningTopic = require("../models/LearningTopic");
const LearningProgress = require("../models/LearningProgress");
const PlacementResource = require("../models/PlacementResource");
const Resume = require("../models/Resume");
const Activity = require("../models/Activity");
const Job = require("../models/Job");
const PlacementApplication = require("../models/PlacementApplication");
const PracticeSet = require("../models/PracticeSet");
const PracticeAttempt = require("../models/PracticeAttempt");
const { ok, paginated, fail, ApiError, parsePagination } = require("../utils/response");
const { idOr404, requireId, searchRegex, slugify, toUser, DIFFICULTIES } = require("../utils/helpers");
const { isValidEmail, isValidPassword } = require("../utils/validators");
const { makeCrud, assertRef } = require("../utils/crud");
const { MODULE_BY_TYPE, ENGAGEMENT_TYPES, MODULES, logActivity } = require("../utils/activity");
const workflow = require("../utils/applicationWorkflow");
const { recruiterEntry, roundName, toAdminApplication, ADMIN_JOB_FIELDS, ADMIN_USER_FIELDS } = require("../utils/applications");
const { dayKey, monthKey, lastNDays, lastNMonths } = require("../utils/dates");
const cascade = require("../utils/cascade");
const { JOB_STATUSES, statusFilter, jobStatus, applicantCounts } = require("../utils/jobs");
const { validateQuestions } = require("../utils/practice");

const { ROLES } = User;

/* ---------------------------------------------------------------- overview */

// GET /api/admin/overview
exports.overview = async (req, res) => {
  const now = new Date();
  const [totalUsers, totalStudents, totalGeneralUsers, totalAdmins, activeUsers, dsaQuestions, interviewQuestions, resumes, placementResources, learningTopics, jobs, openJobs, applications, practiceSets, practiceAttempts] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isActive: { $ne: false } }),
      DSAQuestion.countDocuments(),
      InterviewQuestion.countDocuments(),
      Resume.countDocuments(),
      PlacementResource.countDocuments(),
      LearningTopic.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ deadline: { $gte: now } }),
      PlacementApplication.countDocuments(),
      PracticeSet.countDocuments(),
      PracticeAttempt.countDocuments(),
    ]);
  // Recruiter pipeline (job applications only; Saved rows are private shortlists and excluded)
  const PIPELINE = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];
  const grouped = await PlacementApplication.aggregate([
    { $match: { job: { $type: "objectId" }, applicationStatus: { $in: PIPELINE } } },
    { $group: { _id: "$applicationStatus", count: { $sum: 1 } } },
  ]);
  const applicationsByStatus = Object.fromEntries(PIPELINE.map((s) => [s, grouped.find((g) => g._id === s)?.count || 0]));
  return ok(res, {
    applicationsByStatus,
    totalUsers,
    totalStudents,
    totalGeneralUsers,
    totalAdmins,
    activeUsers,
    dsaQuestions,
    interviewQuestions,
    resumes,
    placementResources,
    learningTopics,
    jobs,
    openJobs,
    applications,
    practiceSets,
    practiceAttempts,
  });
};

// GET /api/admin/analytics
exports.analytics = async (req, res) => {
  const months = lastNMonths(6);
  const days = lastNDays(30);
  const monthExpr = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };

  const [growthRows, engagementRows, dailyRows, resumeRows] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: months[0] } } },
      { $group: { _id: { month: monthExpr, role: "$role" }, n: { $sum: 1 } } },
    ]),
    Activity.aggregate([{ $match: { activityType: { $in: ENGAGEMENT_TYPES } } }, { $group: { _id: "$activityType", n: { $sum: 1 } } }]),
    Activity.aggregate([
      { $match: { activityType: { $in: ENGAGEMENT_TYPES }, timestamp: { $gte: days[0] } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } }, n: { $sum: 1 } } },
    ]),
    Activity.aggregate([
      { $match: { activityType: "resume_saved", timestamp: { $gte: months[0] } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$timestamp" } }, n: { $sum: 1 } } },
    ]),
  ]);

  const monthlyGrowth = months.map((m) => {
    const key = monthKey(m);
    const rows = growthRows.filter((r) => r._id.month === key);
    return {
      month: key,
      users: rows.reduce((sum, r) => sum + r.n, 0),
      students: rows.filter((r) => r._id.role === "student").reduce((sum, r) => sum + r.n, 0),
    };
  });

  // Several activity types can map to one module (v3: application_updated -> Placement)
  const byModule = new Map(MODULES.map((m) => [m, 0]));
  for (const r of engagementRows) {
    const m = MODULE_BY_TYPE[r._id];
    if (m) byModule.set(m, byModule.get(m) + r.n);
  }
  const moduleEngagement = MODULES.map((module) => ({ module, count: byModule.get(module) }));

  const daily = new Map(dailyRows.map((r) => [r._id, r.n]));
  const dailyActivity = days.map((d) => ({ date: dayKey(d), count: daily.get(dayKey(d)) || 0 }));

  const resumeMap = new Map(resumeRows.map((r) => [r._id, r.n]));
  const resumeActivity = months.map((m) => ({ month: monthKey(m), count: resumeMap.get(monthKey(m)) || 0 }));

  return ok(res, { monthlyGrowth, moduleEngagement, dailyActivity, resumeActivity });
};

/* ------------------------------------------------------------------- users */

// GET /api/admin/users?role=&q=&page=&limit=
exports.listUsers = async (req, res) => {
  const { role, q } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (role) {
    if (!ROLES.includes(role)) return fail(res, 400, "Invalid role", { role: `Must be one of: ${ROLES.join(", ")}` });
    filter.role = role;
  }
  if (q && String(q).trim()) filter.$or = [{ name: searchRegex(q) }, { email: searchRegex(q) }];
  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
  ]);
  return paginated(res, users.map(toUser), { total, page, limit });
};

// POST /api/admin/users
exports.createUser = async (req, res) => {
  const { name, email, password, role = "student" } = req.body || {};
  const errors = {};
  if (!name || !String(name).trim()) errors.name = "Name is required";
  if (!email || !isValidEmail(String(email).trim())) errors.email = "A valid email is required";
  if (!isValidPassword(password)) errors.password = "Password must be at least 6 characters";
  if (!ROLES.includes(role)) errors.role = `Must be one of: ${ROLES.join(", ")}`;
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const normalized = String(email).toLowerCase().trim();
  if (await User.exists({ email: normalized })) return fail(res, 409, "Email already registered", { email: "Email already registered" });

  const user = await User.create({ name: String(name).trim(), email: normalized, password: await bcrypt.hash(password, 10), role });
  return ok(res, toUser(user), { status: 201, message: "User created" });
};

// PATCH /api/admin/users/:id { name?, role?, isActive? }
exports.updateUser = async (req, res) => {
  const user = await User.findById(idOr404(req.params.id, "User"));
  if (!user) return fail(res, 404, "User not found");
  const { name, role, isActive } = req.body || {};
  const isSelf = String(user._id) === String(req.user._id);

  const errors = {};
  if (name !== undefined && (typeof name !== "string" || !name.trim())) errors.name = "Name is required";
  if (role !== undefined && !ROLES.includes(role)) errors.role = `Must be one of: ${ROLES.join(", ")}`;
  if (isActive !== undefined && typeof isActive !== "boolean") errors.isActive = "Must be true or false";
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  if (isSelf && role !== undefined && role !== user.role) return fail(res, 400, "You cannot change your own role");
  if (isSelf && isActive === false) return fail(res, 400, "You cannot deactivate your own account");

  if (name !== undefined) user.name = name.trim();
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  await user.save();
  return ok(res, toUser(user), { message: "User updated" });
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  const id = idOr404(req.params.id, "User");
  if (id === String(req.user._id)) return fail(res, 400, "You cannot delete your own account");
  const user = await User.findByIdAndDelete(id);
  if (!user) return fail(res, 404, "User not found");
  await cascade.deleteUserData(user._id);
  return ok(res, null, { message: "User deleted" });
};

// GET /api/admin/students?q=&page=&limit=
exports.listStudents = async (req, res) => {
  const { q } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { role: "student" };
  if (q && String(q).trim()) filter.$or = [{ name: searchRegex(q) }, { email: searchRegex(q) }];

  const [total, students] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
  ]);
  const ids = students.map((s) => s._id);
  const countBy = async (Model, match) => {
    const rows = await Model.aggregate([{ $match: { user: { $in: ids }, ...match } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
    return new Map(rows.map((r) => [String(r._id), r.n]));
  };
  const [dsa, iv, learn, resumes] = await Promise.all([
    countBy(DSAProgress, { status: "Solved" }),
    countBy(InterviewProgress, { completed: true }),
    countBy(LearningProgress, { completed: true }),
    countBy(Resume, {}),
  ]);

  const data = students.map((s) => {
    const k = String(s._id);
    return {
      _id: s._id,
      name: s.name,
      email: s.email,
      isActive: s.isActive !== false,
      createdAt: s.createdAt,
      dsaSolved: dsa.get(k) || 0,
      interviewCompleted: iv.get(k) || 0,
      learningCompleted: learn.get(k) || 0,
      resumeCount: resumes.get(k) || 0,
    };
  });
  return paginated(res, data, { total, page, limit });
};

/* ---------------------------------------------------------- content CRUD */

const difficultyFilter = (query) => {
  if (!query.difficulty) return {};
  if (!DIFFICULTIES.includes(query.difficulty)) throw new ApiError(400, "Invalid difficulty", { difficulty: "Must be Easy, Medium or Hard" });
  return { difficulty: query.difficulty };
};

// Fills `slug` from a name field when creating (or when the name changes and no slug was sent)
const withSlug = (nameField) => async (data, existing) => {
  if (data.slug !== undefined) data.slug = slugify(data.slug);
  else if (data[nameField] !== undefined && (!existing || existing[nameField] !== data[nameField])) data.slug = slugify(data[nameField]);
};

const countMap = async (Model, field) => {
  const rows = await Model.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
};

exports.dsaTopics = makeCrud({
  Model: DSATopic,
  name: "Topic",
  fields: ["topicName", "slug", "description", "order"],
  searchFields: ["topicName", "slug"],
  sort: { order: 1, topicName: 1 },
  prepare: withSlug("topicName"),
  decorate: async (items) => {
    const totals = await countMap(DSAQuestion, "topic");
    return items.map((t) => ({ ...t, totalQuestions: totals.get(String(t._id)) || 0, solvedCount: 0 }));
  },
  blockDelete: async (doc) => ((await DSAQuestion.exists({ topic: doc._id })) ? "Cannot delete a topic that still has questions" : null),
});

exports.dsaQuestions = makeCrud({
  Model: DSAQuestion,
  name: "Question",
  fields: ["topic", "title", "description", "difficulty", "solution", "problemLink", "tags"],
  searchFields: ["title"],
  populate: ["topic", "_id topicName slug"],
  listFilter: (query) => ({ ...(query.topic ? { topic: requireId(query.topic, "topic") } : {}), ...difficultyFilter(query) }),
  prepare: (data) => assertRef(DSATopic, data.topic, "topic", "Topic"),
  afterDelete: (doc) => cascade.deleteDSAQuestionData(doc._id),
});

exports.interviewCategories = makeCrud({
  Model: InterviewCategory,
  name: "Category",
  fields: ["categoryName", "slug", "order"],
  searchFields: ["categoryName", "slug"],
  sort: { order: 1, categoryName: 1 },
  prepare: withSlug("categoryName"),
  decorate: async (items) => {
    const totals = await countMap(InterviewQuestion, "category");
    return items.map((c) => ({ ...c, totalQuestions: totals.get(String(c._id)) || 0, completedCount: 0 }));
  },
  blockDelete: async (doc) =>
    (await InterviewQuestion.exists({ category: doc._id })) ? "Cannot delete a category that still has questions" : null,
});

exports.interviewQuestions = makeCrud({
  Model: InterviewQuestion,
  name: "Question",
  fields: ["category", "question", "answer", "difficulty"],
  searchFields: ["question", "answer"],
  populate: ["category", "_id categoryName slug"],
  listFilter: (query) => ({ ...(query.category ? { category: requireId(query.category, "category") } : {}), ...difficultyFilter(query) }),
  prepare: (data) => assertRef(InterviewCategory, data.category, "category", "Category"),
  afterDelete: (doc) => cascade.deleteInterviewQuestionData(doc._id),
});

exports.placementResources = makeCrud({
  Model: PlacementResource,
  name: "Placement resource",
  fields: ["companyName", "role", "description", "category", "isSample"],
  searchFields: ["companyName", "role", "description"],
  listFilter: (query) => {
    if (!query.category) return {};
    if (!PlacementResource.CATEGORIES.includes(query.category)) {
      throw new ApiError(400, "Invalid category", { category: `Must be one of: ${PlacementResource.CATEGORIES.join(", ")}` });
    }
    return { category: query.category };
  },
  afterDelete: (doc) => cascade.deletePlacementResourceData(doc._id),
});

exports.learningPaths = makeCrud({
  Model: LearningPath,
  name: "Learning path",
  fields: ["language", "slug", "overview", "roadmap", "order"],
  searchFields: ["language", "slug", "overview"],
  sort: { order: 1, language: 1 },
  prepare: withSlug("language"),
  decorate: async (items) => {
    const totals = await countMap(LearningTopic, "path");
    return items.map((p) => ({ ...p, totalTopics: totals.get(String(p._id)) || 0, completedTopics: 0 }));
  },
  blockDelete: async (doc) => ((await LearningTopic.exists({ path: doc._id })) ? "Cannot delete a path that still has topics" : null),
});

exports.learningTopics = makeCrud({
  Model: LearningTopic,
  name: "Learning topic",
  fields: ["path", "title", "notes", "exercises", "order"],
  searchFields: ["title", "notes"],
  sort: { path: 1, order: 1, createdAt: 1 },
  listFilter: (query) => (query.path ? { path: requireId(query.path, "path") } : {}),
  prepare: (data) => assertRef(LearningPath, data.path, "path", "Path"),
  afterDelete: (doc) => cascade.deleteLearningTopicData(doc._id),
});

/* -------------------------------------------------------------- jobs (v2) */

const isValidDate = (v) =>
  (typeof v === "string" || typeof v === "number" || v instanceof Date) && v !== "" && !Number.isNaN(new Date(v).getTime());

const JOB_REQUIRED = { company: "Company", title: "Title", type: "Type", location: "Location", workMode: "Work mode" };

exports.jobs = makeCrud({
  Model: Job,
  name: "Job",
  fields: [
    "company",
    "title",
    "type",
    "location",
    "workMode",
    "ctc",
    "ctcLpa",
    "openings",
    "eligibility",
    "skills",
    "description",
    "responsibilities",
    "rounds",
    "deadline",
    "driveDate",
    "isSample",
  ],
  searchFields: ["company", "title", "location", "skills"],
  sort: { deadline: 1, _id: 1 },
  listFilter: (query) => {
    const filter = {};
    if (query.type) {
      if (!Job.TYPES.includes(query.type)) throw new ApiError(400, "Invalid type", { type: `Must be one of: ${Job.TYPES.join(", ")}` });
      filter.type = query.type;
    }
    const status = query.status || "all";
    if (!JOB_STATUSES.includes(status)) throw new ApiError(400, "Invalid status", { status: `Must be one of: ${JOB_STATUSES.join(", ")}` });
    return { ...filter, ...statusFilter(status) };
  },
  prepare: async (data, existing) => {
    const errors = {};
    for (const [f, label] of Object.entries(JOB_REQUIRED)) {
      const v = data[f];
      if ((!existing && v === undefined) || (v !== undefined && (typeof v !== "string" || !v.trim()))) errors[f] = `${label} is required`;
    }
    if (data.type !== undefined && !errors.type && !Job.TYPES.includes(data.type)) errors.type = `Must be one of: ${Job.TYPES.join(", ")}`;
    if (data.workMode !== undefined && !errors.workMode && !Job.WORK_MODES.includes(data.workMode)) {
      errors.workMode = `Must be one of: ${Job.WORK_MODES.join(", ")}`;
    }
    if ((!existing && data.deadline === undefined) || (data.deadline !== undefined && !isValidDate(data.deadline))) {
      errors.deadline = "A valid deadline (ISO date) is required";
    }
    if (data.driveDate === "") data.driveDate = null;
    if (data.driveDate !== undefined && data.driveDate !== null && !isValidDate(data.driveDate)) {
      errors.driveDate = "driveDate must be a valid ISO date or null";
    }
    for (const f of ["skills", "responsibilities", "rounds"]) {
      if (data[f] !== undefined && (!Array.isArray(data[f]) || data[f].some((x) => typeof x !== "string"))) errors[f] = "Must be a list of text values";
    }
    if (Object.keys(errors).length) throw new ApiError(400, "Validation failed", errors);
  },
  decorate: async (items) => {
    const counts = await applicantCounts(items.map((j) => j._id));
    return items.map((j) => ({ ...j, driveDate: j.driveDate ?? null, status: jobStatus(j), applicantCount: counts.get(String(j._id)) || 0 }));
  },
  afterDelete: (doc) => cascade.deleteJobData(doc._id),
});

/* ------------------------------------------------- applications (v3) */

// Saved rows are the student's private shortlist: never shown to the recruiter
const PIPELINE_STATUSES = PlacementApplication.STATUSES.filter((st) => st !== "Saved");

const adminApplicationsQuery = (filter) =>
  PlacementApplication.find(filter).populate("user", ADMIN_USER_FIELDS).populate("job", ADMIN_JOB_FIELDS);

// GET /api/admin/jobs/:id/applicants  -> AdminApplication[] (excluding Saved)
exports.jobApplicants = async (req, res) => {
  const job = await Job.findById(idOr404(req.params.id, "Job")).lean();
  if (!job) return fail(res, 404, "Job not found");
  const apps = await adminApplicationsQuery({ job: job._id, applicationStatus: { $ne: "Saved" } })
    .sort({ updatedAt: -1, _id: -1 })
    .lean();
  const now = new Date();
  return ok(
    res,
    apps.filter((a) => a.user && a.job).map((a) => toAdminApplication(a, now))
  );
};

// GET /api/admin/applications?job=&status=&q=&page=&limit=
exports.listApplications = async (req, res) => {
  const { job, status, q } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { job: { $type: "objectId" }, applicationStatus: { $ne: "Saved" } };
  if (job) filter.job = requireId(job, "job");
  if (status) {
    if (!PIPELINE_STATUSES.includes(status)) {
      return fail(res, 400, "Invalid status", { status: `Must be one of: ${PIPELINE_STATUSES.join(", ")}` });
    }
    filter.applicationStatus = status;
  }
  if (q && String(q).trim()) {
    const rx = searchRegex(q);
    const [userIds, jobIds] = await Promise.all([
      User.distinct("_id", { $or: [{ name: rx }, { email: rx }] }),
      Job.distinct("_id", { $or: [{ company: rx }, { title: rx }] }),
    ]);
    filter.$or = [{ user: { $in: userIds } }, { job: { $in: jobIds } }];
  }
  const [total, apps] = await Promise.all([
    PlacementApplication.countDocuments(filter),
    adminApplicationsQuery(filter).sort({ updatedAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
  ]);
  const now = new Date();
  return paginated(res, apps.map((a) => toAdminApplication(a, now)), { total, page, limit });
};

// PATCH /api/admin/applications/:id  { applicationStatus, round?, message? }
exports.updateApplication = async (req, res) => {
  const { applicationStatus, round, message } = req.body || {};
  const errors = {};
  if (!PlacementApplication.STATUSES.includes(applicationStatus)) {
    errors.applicationStatus = `Must be one of: ${workflow.RECRUITER_TARGETS.join(", ")}`;
  }
  if (round !== undefined && round !== null && !(Number.isInteger(round) && round >= 0)) {
    errors.round = "Round must be a whole number (0-based index into the job's rounds)";
  }
  if (message !== undefined && message !== null) {
    if (typeof message !== "string") errors.message = "Message must be text";
    else if (message.trim().length > 500) errors.message = "Message must be at most 500 characters";
  }
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  // Only job applications are part of the recruiter pipeline (legacy resource rows are 404 here)
  const app = await PlacementApplication.findOne({ _id: idOr404(req.params.id, "Application"), job: { $type: "objectId" } });
  if (!app) return fail(res, 404, "Application not found");
  const job = await Job.findById(app.job).lean();
  if (!job) return fail(res, 404, "Application not found");

  const result = workflow.recruiterTransition({
    current: app.applicationStatus,
    next: applicationStatus,
    round: round ?? undefined,
    currentRound: app.currentRound,
    roundsCount: (job.rounds || []).length,
    previous: workflow.previousStatus(app.timeline, app.applicationStatus),
  });
  if (!result.ok) return fail(res, 400, result.error, result.field ? { [result.field]: result.error } : undefined);

  const text = typeof message === "string" ? message.trim() : "";
  const entry = recruiterEntry({ status: result.status, round: result.currentRound, job, message: text });
  app.applicationStatus = result.status;
  app.currentRound = result.currentRound;
  app.timeline.push(entry);
  await app.save();

  await logActivity(app.user, "application_updated", {
    applicationId: app._id,
    jobId: job._id,
    company: job.company,
    title: job.title,
    status: result.status,
    roundName: entry.roundName || roundName(job, result.currentRound) || null,
  });

  const full = await adminApplicationsQuery({ _id: app._id }).lean();
  return ok(res, toAdminApplication(full[0]), { message: "Application updated" });
};

/* ----------------------------------------------------- practice sets (v2) */

exports.practiceSets = makeCrud({
  Model: PracticeSet,
  name: "Practice set",
  fields: ["title", "slug", "category", "difficulty", "durationMinutes", "description", "order", "questions"],
  searchFields: ["title", "slug", "description"],
  sort: { category: 1, order: 1, title: 1 },
  listFilter: (query) => {
    if (!query.category) return {};
    if (!PracticeSet.CATEGORIES.includes(query.category)) {
      throw new ApiError(400, "Invalid category", { category: `Must be one of: ${PracticeSet.CATEGORIES.join(", ")}` });
    }
    return { category: query.category };
  },
  prepare: async (data, existing) => {
    await withSlug("title")(data, existing);
    const errors = validateQuestions(data.questions, { required: !existing });
    if (Object.keys(errors).length) throw new ApiError(400, "Validation failed", errors);
    if (data.questions) {
      data.questions = data.questions.map((q) => ({
        ...(q._id && /^[a-f\d]{24}$/i.test(String(q._id)) ? { _id: q._id } : {}),
        question: q.question.trim(),
        options: q.options.map((o) => o.trim()),
        answerIndex: q.answerIndex,
        explanation: q.explanation || "",
      }));
    }
  },
  // `attempts` here counts every student's attempts (admin view)
  decorate: async (items) => {
    const attempts = await countMap(PracticeAttempt, "practiceSet");
    return items.map((s) => ({ ...s, questionCount: (s.questions || []).length, attempts: attempts.get(String(s._id)) || 0, bestPercent: null }));
  },
  afterDelete: (doc) => cascade.deletePracticeSetData(doc._id),
});

