const mongoose = require("mongoose");
const InterviewCategory = require("../models/InterviewCategory");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewProgress = require("../models/InterviewProgress");
const Bookmark = require("../models/Bookmark");
const { ok, paginated, fail, ApiError, parsePagination } = require("../utils/response");
const { requireId, idOr404, searchRegex, DIFFICULTIES } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");

const CATEGORY_FIELDS = "_id categoryName slug";

const annotate = async (questions, userId) => {
  const ids = questions.map((q) => q._id);
  const [progress, bookmarks] = await Promise.all([
    InterviewProgress.find({ user: userId, question: { $in: ids }, completed: true }).lean(),
    Bookmark.find({ user: userId, resourceType: "interview", resourceId: { $in: ids } }).lean(),
  ]);
  const done = new Set(progress.map((p) => String(p.question)));
  const bookmarked = new Set(bookmarks.map((b) => String(b.resourceId)));
  return questions.map((q) => ({ ...q, completed: done.has(String(q._id)), bookmarked: bookmarked.has(String(q._id)) }));
};

// GET /api/interview/categories
exports.listCategories = async (req, res) => {
  const [categories, totals, completedIds] = await Promise.all([
    InterviewCategory.find().sort({ order: 1, categoryName: 1 }).lean(),
    InterviewQuestion.aggregate([{ $group: { _id: "$category", total: { $sum: 1 } } }]),
    req.user.role === "student" ? InterviewProgress.distinct("question", { user: req.user._id, completed: true }) : [],
  ]);
  const totalMap = new Map(totals.map((r) => [String(r._id), r.total]));
  let completedMap = new Map();
  if (completedIds.length) {
    const rows = await InterviewQuestion.aggregate([
      { $match: { _id: { $in: completedIds } } },
      { $group: { _id: "$category", completed: { $sum: 1 } } },
    ]);
    completedMap = new Map(rows.map((r) => [String(r._id), r.completed]));
  }
  return ok(
    res,
    categories.map((c) => ({
      ...c,
      totalQuestions: totalMap.get(String(c._id)) || 0,
      completedCount: completedMap.get(String(c._id)) || 0,
    }))
  );
};

// GET /api/interview/questions
exports.listQuestions = async (req, res) => {
  const { category, difficulty, q, bookmarked, completed } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const and = [];

  if (category) and.push({ category: requireId(category, "category") });
  if (difficulty) {
    if (!DIFFICULTIES.includes(difficulty)) throw new ApiError(400, "Invalid difficulty", { difficulty: "Must be Easy, Medium or Hard" });
    and.push({ difficulty });
  }
  if (q && String(q).trim()) and.push({ question: searchRegex(q) });
  if (bookmarked === "true") {
    const ids = await Bookmark.distinct("resourceId", { user: req.user._id, resourceType: "interview" });
    and.push({ _id: { $in: ids } });
  }
  if (completed !== undefined && completed !== "") {
    if (completed !== "true" && completed !== "false") {
      throw new ApiError(400, "Invalid completed filter", { completed: "Must be true or false" });
    }
    const ids = await InterviewProgress.distinct("question", { user: req.user._id, completed: true });
    and.push({ _id: completed === "true" ? { $in: ids } : { $nin: ids } });
  }
  const query = and.length ? { $and: and } : {};

  const [total, questions] = await Promise.all([
    InterviewQuestion.countDocuments(query),
    InterviewQuestion.find(query).sort({ createdAt: 1, _id: 1 }).skip(skip).limit(limit).populate("category", CATEGORY_FIELDS).lean(),
  ]);
  return paginated(res, await annotate(questions, req.user._id), { total, page, limit });
};

// PUT /api/interview/progress/:questionId
exports.updateProgress = async (req, res) => {
  const { completed } = req.body || {};
  if (typeof completed !== "boolean") {
    return fail(res, 400, "completed must be a boolean", { completed: "Must be true or false" });
  }
  const questionId = idOr404(req.params.questionId, "Question");
  const question = await InterviewQuestion.findById(questionId).lean();
  if (!question) return fail(res, 404, "Question not found");

  const existing = await InterviewProgress.findOne({ user: req.user._id, question: questionId }).lean();
  const progress = await InterviewProgress.findOneAndUpdate(
    { user: req.user._id, question: questionId },
    { $set: { completed, completedAt: completed ? existing?.completedAt || new Date() : null } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();

  if (completed && !existing?.completed) {
    await logActivity(req.user._id, "interview_completed", { questionId: question._id, question: question.question });
  }
  return ok(res, { questionId: question._id, completed: progress.completed });
};

// GET /api/interview/progress/summary
exports.getSummary = async (req, res) => {
  const [categories, questions, completedIds] = await Promise.all([
    InterviewCategory.find().sort({ order: 1, categoryName: 1 }).lean(),
    InterviewQuestion.find({}, "_id category").lean(),
    InterviewProgress.distinct("question", { user: req.user._id, completed: true }),
  ]);
  const done = new Set(completedIds.map(String));
  const byCat = new Map(categories.map((c) => [String(c._id), { categoryId: c._id, categoryName: c.categoryName, total: 0, completed: 0 }]));
  let completed = 0;
  for (const q of questions) {
    const isDone = done.has(String(q._id));
    if (isDone) completed++;
    const c = byCat.get(String(q.category));
    if (c) {
      c.total++;
      if (isDone) c.completed++;
    }
  }
  return ok(res, { total: questions.length, completed, byCategory: [...byCat.values()] });
};

// GET /api/interview/mock?category=&count=5
exports.getMock = async (req, res) => {
  const { category } = req.query;
  let count = 5;
  if (req.query.count !== undefined && req.query.count !== "") {
    count = Number(req.query.count);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      return fail(res, 400, "count must be an integer between 1 and 20", { count: "Must be between 1 and 20" });
    }
  }
  const match = {};
  if (category) match.category = new mongoose.Types.ObjectId(requireId(category, "category"));

  const sampled = await InterviewQuestion.aggregate([{ $match: match }, { $sample: { size: count } }]);
  const populated = await InterviewQuestion.populate(sampled, { path: "category", select: CATEGORY_FIELDS });
  const clean = populated.map((q) => (typeof q.toObject === "function" ? q.toObject() : q));
  return ok(res, await annotate(clean, req.user._id));
};
