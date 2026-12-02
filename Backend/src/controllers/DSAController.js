const DSATopic = require("../models/DSATopic");
const DSAQuestion = require("../models/DSAQuestion");
const DSAProgress = require("../models/DSAProgress");
const Bookmark = require("../models/Bookmark");
const CodeDraft = require("../models/CodeDraft");
const { ok, paginated, fail, ApiError, parsePagination } = require("../utils/response");
const { requireId, idOr404, searchRegex, DIFFICULTIES } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");

const STATUSES = ["Not Started", "Attempted", "Solved"];
const TOPIC_FIELDS = "_id topicName slug";

// Adds per-user `status`, `bookmarked` and (v3) `hasCode` to a list of lean questions
const annotate = async (questions, userId) => {
  const ids = questions.map((q) => q._id);
  const [progress, bookmarks, withCode] = await Promise.all([
    DSAProgress.find({ user: userId, question: { $in: ids } }).lean(),
    Bookmark.find({ user: userId, resourceType: "dsa", resourceId: { $in: ids } }).lean(),
    // a draft counts once it has any non-whitespace character
    CodeDraft.distinct("question", { user: userId, question: { $in: ids }, code: /\S/ }),
  ]);
  const statusById = new Map(progress.map((p) => [String(p.question), p.status]));
  const bookmarked = new Set(bookmarks.map((b) => String(b.resourceId)));
  const hasCode = new Set(withCode.map(String));
  return questions.map((q) => ({
    ...q,
    status: statusById.get(String(q._id)) || "Not Started",
    bookmarked: bookmarked.has(String(q._id)),
    hasCode: hasCode.has(String(q._id)),
  }));
};

// Map topicId -> question count
const countByTopic = async () => {
  const rows = await DSAQuestion.aggregate([{ $group: { _id: "$topic", total: { $sum: 1 } } }]);
  return new Map(rows.map((r) => [String(r._id), r.total]));
};

// Map topicId -> solved count for one user
const solvedByTopic = async (userId) => {
  const solvedIds = await DSAProgress.distinct("question", { user: userId, status: "Solved" });
  if (!solvedIds.length) return new Map();
  const rows = await DSAQuestion.aggregate([
    { $match: { _id: { $in: solvedIds } } },
    { $group: { _id: "$topic", solved: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.solved]));
};

// GET /api/dsa/topics
exports.listTopics = async (req, res) => {
  const [topics, totals, solved] = await Promise.all([
    DSATopic.find().sort({ order: 1, topicName: 1 }).lean(),
    countByTopic(),
    req.user.role === "student" ? solvedByTopic(req.user._id) : new Map(),
  ]);
  return ok(
    res,
    topics.map((t) => ({
      ...t,
      totalQuestions: totals.get(String(t._id)) || 0,
      solvedCount: solved.get(String(t._id)) || 0,
    }))
  );
};

// GET /api/dsa/questions
exports.listQuestions = async (req, res) => {
  const { topic, difficulty, q, bookmarked, status } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { $and: [] };

  if (topic) filter.$and.push({ topic: requireId(topic, "topic") });
  if (difficulty) {
    if (!DIFFICULTIES.includes(difficulty)) throw new ApiError(400, "Invalid difficulty", { difficulty: "Must be Easy, Medium or Hard" });
    filter.$and.push({ difficulty });
  }
  if (q && String(q).trim()) filter.$and.push({ title: searchRegex(q) });
  if (bookmarked === "true") {
    const ids = await Bookmark.distinct("resourceId", { user: req.user._id, resourceType: "dsa" });
    filter.$and.push({ _id: { $in: ids } });
  }
  if (status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, "Invalid status", { status: `Must be one of: ${STATUSES.join(", ")}` });
    if (status === "Not Started") {
      const started = await DSAProgress.distinct("question", { user: req.user._id, status: { $in: ["Attempted", "Solved"] } });
      filter.$and.push({ _id: { $nin: started } });
    } else {
      const ids = await DSAProgress.distinct("question", { user: req.user._id, status });
      filter.$and.push({ _id: { $in: ids } });
    }
  }
  const query = filter.$and.length ? filter : {};

  const [total, questions] = await Promise.all([
    DSAQuestion.countDocuments(query),
    DSAQuestion.find(query).sort({ createdAt: 1, _id: 1 }).skip(skip).limit(limit).populate("topic", TOPIC_FIELDS).lean(),
  ]);
  return paginated(res, await annotate(questions, req.user._id), { total, page, limit });
};

// GET /api/dsa/questions/:id
exports.getQuestion = async (req, res) => {
  const question = await DSAQuestion.findById(idOr404(req.params.id, "Question")).populate("topic", TOPIC_FIELDS).lean();
  if (!question) return fail(res, 404, "Question not found");
  const [annotated] = await annotate([question], req.user._id);
  return ok(res, annotated);
};

// PUT /api/dsa/progress/:questionId
exports.updateProgress = async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) {
    return fail(res, 400, "Invalid status", { status: `Must be one of: ${STATUSES.join(", ")}` });
  }
  const questionId = idOr404(req.params.questionId, "Question");
  const question = await DSAQuestion.findById(questionId).lean();
  if (!question) return fail(res, 404, "Question not found");

  const existing = await DSAProgress.findOne({ user: req.user._id, question: questionId }).lean();
  const wasSolved = existing?.status === "Solved";
  const completedAt = status === "Solved" ? (wasSolved && existing.completedAt) || new Date() : null;

  const progress = await DSAProgress.findOneAndUpdate(
    { user: req.user._id, question: questionId },
    { $set: { status, completedAt } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();

  if (status === "Solved" && !wasSolved) {
    await logActivity(req.user._id, "dsa_solved", { questionId: question._id, title: question.title, difficulty: question.difficulty });
  }

  return ok(res, { questionId: question._id, status: progress.status, completedAt: progress.completedAt });
};

// GET /api/dsa/progress/summary
exports.getSummary = async (req, res) => {
  const userId = req.user._id;
  const [topics, questions, progress] = await Promise.all([
    DSATopic.find().sort({ order: 1, topicName: 1 }).lean(),
    DSAQuestion.find({}, "_id topic difficulty").lean(),
    DSAProgress.find({ user: userId, status: { $in: ["Attempted", "Solved"] } }, "question status").lean(),
  ]);
  const statusById = new Map(progress.map((p) => [String(p.question), p.status]));

  const byTopicMap = new Map(topics.map((t) => [String(t._id), { topicId: t._id, topicName: t.topicName, total: 0, solved: 0 }]));
  const byDifficulty = { Easy: { total: 0, solved: 0 }, Medium: { total: 0, solved: 0 }, Hard: { total: 0, solved: 0 } };
  let solved = 0;
  let attempted = 0;

  for (const q of questions) {
    const st = statusById.get(String(q._id));
    const isSolved = st === "Solved";
    if (isSolved) solved++;
    if (st === "Attempted") attempted++;
    const t = byTopicMap.get(String(q.topic));
    if (t) {
      t.total++;
      if (isSolved) t.solved++;
    }
    if (byDifficulty[q.difficulty]) {
      byDifficulty[q.difficulty].total++;
      if (isSolved) byDifficulty[q.difficulty].solved++;
    }
  }

  return ok(res, { total: questions.length, solved, attempted, byTopic: [...byTopicMap.values()], byDifficulty });
};

/* -------------------------------------------------------- code drafts (v3) */

const { LANGUAGES, MAX_CODE_LENGTH } = CodeDraft;
const toDraft = (d) => ({ language: d.language, code: d.code || "", updatedAt: d.updatedAt });

const findQuestionOr404 = async (id) => {
  const question = await DSAQuestion.findById(idOr404(id, "Question"), "_id").lean();
  if (!question) throw new ApiError(404, "Question not found");
  return question;
};

const checkLanguage = (language) => {
  if (!LANGUAGES.includes(language)) {
    throw new ApiError(400, "Invalid language", { language: `Must be one of: ${LANGUAGES.join(", ")}` });
  }
};

// GET /api/dsa/questions/:id/code
exports.listCode = async (req, res) => {
  const question = await findQuestionOr404(req.params.id);
  const drafts = await CodeDraft.find({ user: req.user._id, question: question._id }).lean();
  drafts.sort((a, b) => LANGUAGES.indexOf(a.language) - LANGUAGES.indexOf(b.language));
  return ok(res, drafts.map(toDraft));
};

// PUT /api/dsa/questions/:id/code  { language, code }
exports.saveCode = async (req, res) => {
  const { language, code } = req.body || {};
  const errors = {};
  if (!LANGUAGES.includes(language)) errors.language = `Must be one of: ${LANGUAGES.join(", ")}`;
  if (typeof code !== "string") errors.code = "Code must be text";
  else if (code.length > MAX_CODE_LENGTH) errors.code = "Code must be at most 50,000 characters";
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const question = await findQuestionOr404(req.params.id);
  const draft = await CodeDraft.findOneAndUpdate(
    { user: req.user._id, question: question._id, language },
    { $set: { code } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
  ).lean();

  // Writing real code counts as an attempt (no Activity). Never downgrades Solved.
  if (code.trim()) {
    await DSAProgress.updateOne(
      { user: req.user._id, question: question._id, status: { $nin: ["Attempted", "Solved"] } },
      { $set: { status: "Attempted", completedAt: null } },
      { upsert: true }
    ).catch((err) => {
      // A concurrent request created the progress row first: it is already started
      if (err.code !== 11000) throw err;
    });
  }
  return ok(res, toDraft(draft), { message: "Code saved" });
};

// DELETE /api/dsa/questions/:id/code/:language  (idempotent)
exports.deleteCode = async (req, res) => {
  checkLanguage(req.params.language);
  const question = await findQuestionOr404(req.params.id);
  await CodeDraft.deleteOne({ user: req.user._id, question: question._id, language: req.params.language });
  return ok(res, null, { message: "Code reset" });
};
