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
const { ok, paginated, fail, ApiError, parsePagination } = require("../utils/response");
const { idOr404, requireId, searchRegex, slugify, toUser, DIFFICULTIES } = require("../utils/helpers");
const { isValidEmail, isValidPassword } = require("../utils/validators");
const { makeCrud, assertRef } = require("../utils/crud");
const { MODULE_BY_TYPE, STUDY_TYPES } = require("../utils/activity");
const { dayKey, monthKey, lastNDays, lastNMonths } = require("../utils/dates");
const cascade = require("../utils/cascade");

const { ROLES } = User;

/* ---------------------------------------------------------------- overview */

// GET /api/admin/overview
exports.overview = async (req, res) => {
  const [totalUsers, totalStudents, totalGeneralUsers, totalAdmins, activeUsers, dsaQuestions, interviewQuestions, resumes, placementResources, learningTopics] =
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
    ]);
  return ok(res, { totalUsers, totalStudents, totalGeneralUsers, totalAdmins, activeUsers, dsaQuestions, interviewQuestions, resumes, placementResources, learningTopics });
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
    Activity.aggregate([{ $match: { activityType: { $in: STUDY_TYPES } } }, { $group: { _id: "$activityType", n: { $sum: 1 } } }]),
    Activity.aggregate([
      { $match: { activityType: { $in: STUDY_TYPES }, timestamp: { $gte: days[0] } } },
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

  const engagement = new Map(engagementRows.map((r) => [r._id, r.n]));
  const moduleEngagement = Object.entries(MODULE_BY_TYPE).map(([type, module]) => ({ module, count: engagement.get(type) || 0 }));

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
