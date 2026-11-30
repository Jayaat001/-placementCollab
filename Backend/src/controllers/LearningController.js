const LearningPath = require("../models/LearningPath");
const LearningTopic = require("../models/LearningTopic");
const LearningProgress = require("../models/LearningProgress");
const { ok, fail } = require("../utils/response");
const { idOr404 } = require("../utils/helpers");
const { logActivity } = require("../utils/activity");

const completedTopicIds = async (user) =>
  user.role === "admin" ? [] : LearningProgress.distinct("topic", { user: user._id, completed: true });

// All paths (no topics) with totalTopics / completedTopics for this user
const pathsWithProgress = async (user) => {
  const [paths, totals, doneIds] = await Promise.all([
    LearningPath.find().sort({ order: 1, language: 1 }).lean(),
    LearningTopic.aggregate([{ $group: { _id: "$path", total: { $sum: 1 } } }]),
    completedTopicIds(user),
  ]);
  const totalMap = new Map(totals.map((r) => [String(r._id), r.total]));
  let doneMap = new Map();
  if (doneIds.length) {
    const rows = await LearningTopic.aggregate([
      { $match: { _id: { $in: doneIds } } },
      { $group: { _id: "$path", done: { $sum: 1 } } },
    ]);
    doneMap = new Map(rows.map((r) => [String(r._id), r.done]));
  }
  return paths.map((p) => ({
    ...p,
    totalTopics: totalMap.get(String(p._id)) || 0,
    completedTopics: doneMap.get(String(p._id)) || 0,
  }));
};

// GET /api/learning/paths
exports.listPaths = async (req, res) => ok(res, await pathsWithProgress(req.user));

// GET /api/learning/paths/:slug
exports.getPath = async (req, res) => {
  const path = await LearningPath.findOne({ slug: String(req.params.slug).toLowerCase() }).lean();
  if (!path) return fail(res, 404, "Learning path not found");

  const [topics, doneIds] = await Promise.all([
    LearningTopic.find({ path: path._id }).sort({ order: 1, createdAt: 1 }).lean(),
    completedTopicIds(req.user),
  ]);
  const done = new Set(doneIds.map(String));
  const shaped = topics.map((t) => ({ ...t, completed: done.has(String(t._id)) }));

  return ok(res, {
    ...path,
    totalTopics: shaped.length,
    completedTopics: shaped.filter((t) => t.completed).length,
    topics: shaped,
  });
};

// PUT /api/learning/progress/:topicId
exports.updateProgress = async (req, res) => {
  const { completed } = req.body || {};
  if (typeof completed !== "boolean") {
    return fail(res, 400, "completed must be a boolean", { completed: "Must be true or false" });
  }
  const topicId = idOr404(req.params.topicId, "Topic");
  const topic = await LearningTopic.findById(topicId).populate("path", "language slug").lean();
  if (!topic) return fail(res, 404, "Topic not found");

  const existing = await LearningProgress.findOne({ user: req.user._id, topic: topicId }).lean();
  const progress = await LearningProgress.findOneAndUpdate(
    { user: req.user._id, topic: topicId },
    { $set: { completed, completedAt: completed ? existing?.completedAt || new Date() : null } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();

  if (completed && !existing?.completed) {
    await logActivity(req.user._id, "learning_completed", {
      topicId: topic._id,
      title: topic.title,
      language: topic.path?.language,
    });
  }
  return ok(res, { topicId: topic._id, completed: progress.completed });
};

exports.pathsWithProgress = pathsWithProgress;
