const PracticeSet = require("../models/PracticeSet");
const PracticeAttempt = require("../models/PracticeAttempt");
const { ok, fail } = require("../utils/response");
const { idOr404, isValidId } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");
const { gradeAttempt } = require("../utils/practice");

const { CATEGORIES, CATEGORY_ORDER } = PracticeSet;
const SET_REF_FIELDS = "_id title slug category";

// Public set shape: never includes questions/answers
const setSummary = (s, stats) => ({
  _id: s._id,
  title: s.title,
  slug: s.slug,
  category: s.category,
  difficulty: s.difficulty,
  durationMinutes: s.durationMinutes,
  description: s.description || "",
  order: s.order ?? 0,
  questionCount: (s.questions || []).length,
  attempts: stats?.attempts || 0,
  bestPercent: stats ? stats.bestPercent : null,
  createdAt: s.createdAt,
  updatedAt: s.updatedAt,
});

// Map setId -> { attempts, bestPercent } for one student
const statsBySet = async (user) => {
  if (user.role !== "student") return new Map();
  const rows = await PracticeAttempt.aggregate([
    { $match: { user: user._id } },
    { $group: { _id: "$practiceSet", attempts: { $sum: 1 }, bestPercent: { $max: "$percent" } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { attempts: r.attempts, bestPercent: r.bestPercent }]));
};

const attemptShape = (a, { withReview }) => {
  const out = {
    _id: a._id,
    set: a.practiceSet && typeof a.practiceSet === "object" && a.practiceSet.slug ? a.practiceSet : null,
    score: a.score,
    total: a.total,
    percent: a.percent,
    timeTakenSec: a.timeTakenSec || 0,
    createdAt: a.createdAt,
  };
  if (withReview) out.review = a.review || [];
  return out;
};

const findSetBySlug = (slug) => PracticeSet.findOne({ slug: String(slug).toLowerCase() }).lean();

// GET /api/practice/sets?category=
exports.listSets = async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category) {
    if (!CATEGORIES.includes(category)) return fail(res, 400, "Invalid category", { category: `Must be one of: ${CATEGORIES.join(", ")}` });
    filter.category = category;
  }
  const [sets, stats] = await Promise.all([
    PracticeSet.find(filter).select("-questions.answerIndex -questions.explanation").sort({ category: 1, order: 1, title: 1 }).lean(),
    statsBySet(req.user),
  ]);
  return ok(res, sets.map((s) => setSummary(s, stats.get(String(s._id)))));
};

// GET /api/practice/sets/:slug  (answers and explanations are never sent)
exports.getSet = async (req, res) => {
  const set = await findSetBySlug(req.params.slug);
  if (!set) return fail(res, 404, "Practice set not found");
  const stats = await statsBySet(req.user);
  return ok(res, {
    ...setSummary(set, stats.get(String(set._id))),
    questions: set.questions.map((q) => ({ _id: q._id, question: q.question, options: q.options })),
  });
};

// POST /api/practice/sets/:slug/attempts  { answers: [{ questionId, selectedIndex }], timeTakenSec }
exports.submitAttempt = async (req, res) => {
  const body = req.body || {};
  const errors = {};
  const answers = body.answers === undefined ? [] : body.answers;
  if (!Array.isArray(answers)) {
    errors.answers = "answers must be an array";
  } else if (
    answers.some(
      (a) =>
        !a ||
        typeof a !== "object" ||
        !isValidId(String(a.questionId ?? "")) ||
        !(a.selectedIndex === null || a.selectedIndex === undefined || (Number.isInteger(a.selectedIndex) && a.selectedIndex >= 0))
    )
  ) {
    errors.answers = "Each answer needs a valid questionId and a selectedIndex that is a non-negative integer or null";
  }
  let timeTakenSec = 0;
  if (body.timeTakenSec !== undefined && body.timeTakenSec !== null) {
    const t = Number(body.timeTakenSec);
    if (typeof body.timeTakenSec === "boolean" || !Number.isFinite(t) || t < 0) errors.timeTakenSec = "timeTakenSec must be a non-negative number";
    else timeTakenSec = Math.round(t);
  }
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const set = await findSetBySlug(req.params.slug);
  if (!set) return fail(res, 404, "Practice set not found");

  const result = gradeAttempt(set, answers);
  const attempt = await PracticeAttempt.create({ user: req.user._id, practiceSet: set._id, timeTakenSec, ...result });

  await logActivity(req.user._id, "practice_completed", {
    attemptId: attempt._id,
    slug: set.slug,
    title: set.title,
    score: result.score,
    total: result.total,
  });

  const full = await PracticeAttempt.findById(attempt._id).populate("practiceSet", SET_REF_FIELDS).lean();
  return ok(res, attemptShape(full, { withReview: true }), { status: 201, message: "Attempt submitted" });
};

// GET /api/practice/attempts?set=<slug>&limit=10
exports.listAttempts = async (req, res) => {
  let limit = parseInt(req.query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 10;
  if (limit > 100) limit = 100;

  const filter = { user: req.user._id };
  if (req.query.set) {
    const set = await PracticeSet.findOne({ slug: String(req.query.set).toLowerCase() }, "_id").lean();
    if (!set) return ok(res, []);
    filter.practiceSet = set._id;
  }
  const attempts = await PracticeAttempt.find(filter)
    .select("-review")
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .populate("practiceSet", SET_REF_FIELDS)
    .lean();
  return ok(res, attempts.map((a) => attemptShape(a, { withReview: false })));
};

// GET /api/practice/attempts/:id  (owner only)
exports.getAttempt = async (req, res) => {
  const attempt = await PracticeAttempt.findOne({ _id: idOr404(req.params.id, "Attempt"), user: req.user._id })
    .populate("practiceSet", SET_REF_FIELDS)
    .lean();
  if (!attempt) return fail(res, 404, "Attempt not found");
  return ok(res, attemptShape(attempt, { withReview: true }));
};

// GET /api/practice/summary
exports.getSummary = async (req, res) => {
  const [sets, attempts] = await Promise.all([
    PracticeSet.find({}, "_id category").lean(),
    PracticeAttempt.find({ user: req.user._id }, "practiceSet percent").lean(),
  ]);
  const categoryBySet = new Map(sets.map((s) => [String(s._id), s.category]));
  // Attempts on deleted sets cascade away, but ignore any stragglers
  const live = attempts.filter((a) => categoryBySet.has(String(a.practiceSet)));

  const avg = (list) => (list.length ? Math.round(list.reduce((sum, a) => sum + a.percent, 0) / list.length) : 0);

  const byCategory = CATEGORY_ORDER.filter((c) => sets.some((s) => s.category === c)).map((category) => {
    const catAttempts = live.filter((a) => categoryBySet.get(String(a.practiceSet)) === category);
    return {
      category,
      sets: sets.filter((s) => s.category === category).length,
      attempts: catAttempts.length,
      avgPercent: avg(catAttempts),
    };
  });

  return ok(res, {
    totalSets: sets.length,
    setsAttempted: new Set(live.map((a) => String(a.practiceSet))).size,
    attempts: live.length,
    avgPercent: avg(live),
    bestPercent: live.reduce((max, a) => Math.max(max, a.percent), 0),
    byCategory,
  });
};

