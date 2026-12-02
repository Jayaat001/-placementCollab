const Bookmark = require("../models/Bookmark");
const DSAQuestion = require("../models/DSAQuestion");
const InterviewQuestion = require("../models/InterviewQuestion");
const LearningTopic = require("../models/LearningTopic");
const PlacementResource = require("../models/PlacementResource");
const Job = require("../models/Job");
const { ok, fail } = require("../utils/response");
const { isValidId, idOr404 } = require("../utils/helpers");

const TYPES = Bookmark.RESOURCE_TYPES;

// How to load a resource of each type and derive the bookmark title/subtitle
const RESOLVERS = {
  dsa: {
    load: (ids) => DSAQuestion.find({ _id: { $in: ids } }).populate("topic", "topicName").lean(),
    describe: (d) => ({ title: d.title, subtitle: d.topic?.topicName || "" }),
  },
  interview: {
    load: (ids) => InterviewQuestion.find({ _id: { $in: ids } }).populate("category", "categoryName").lean(),
    describe: (d) => ({ title: d.question, subtitle: d.category?.categoryName || "" }),
  },
  learning: {
    load: (ids) => LearningTopic.find({ _id: { $in: ids } }).populate("path", "language").lean(),
    describe: (d) => ({ title: d.title, subtitle: d.path?.language || "" }),
  },
  placement: {
    load: (ids) => PlacementResource.find({ _id: { $in: ids } }).lean(),
    describe: (d) => ({ title: d.companyName, subtitle: d.role }),
  },
  job: {
    load: (ids) => Job.find({ _id: { $in: ids } }).lean(),
    describe: (d) => ({ title: d.company, subtitle: d.title }),
  },
};

// Turns raw bookmark docs into the contract `Bookmark` shape (drops dangling ones)
const resolveBookmarks = async (bookmarks) => {
  const byType = {};
  for (const b of bookmarks) (byType[b.resourceType] ||= []).push(b.resourceId);

  const lookup = new Map();
  await Promise.all(
    Object.entries(byType).map(async ([type, ids]) => {
      const docs = await RESOLVERS[type].load(ids);
      for (const d of docs) lookup.set(`${type}:${d._id}`, RESOLVERS[type].describe(d));
    })
  );

  return bookmarks
    .map((b) => {
      const info = lookup.get(`${b.resourceType}:${b.resourceId}`);
      if (!info) return null;
      return {
        _id: b._id,
        resourceType: b.resourceType,
        resourceId: b.resourceId,
        title: info.title,
        subtitle: info.subtitle,
        createdAt: b.createdAt,
      };
    })
    .filter(Boolean);
};

// GET /api/bookmarks?type=
exports.listBookmarks = async (req, res) => {
  const { type } = req.query;
  const filter = { user: req.user._id };
  if (type) {
    if (!TYPES.includes(type)) return fail(res, 400, "Invalid type", { type: `Must be one of: ${TYPES.join(", ")}` });
    filter.resourceType = type;
  }
  const bookmarks = await Bookmark.find(filter).sort({ createdAt: -1, _id: -1 }).lean();
  return ok(res, await resolveBookmarks(bookmarks));
};

// POST /api/bookmarks/toggle
exports.toggleBookmark = async (req, res) => {
  const { resourceType, resourceId } = req.body || {};
  const errors = {};
  if (!TYPES.includes(resourceType)) errors.resourceType = `Must be one of: ${TYPES.join(", ")}`;
  if (!isValidId(String(resourceId ?? ""))) errors.resourceId = "A valid resourceId is required";
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  const [resource] = await RESOLVERS[resourceType].load([resourceId]);
  if (!resource) return fail(res, 404, "Resource not found");

  const key = { user: req.user._id, resourceType, resourceId };
  const removed = await Bookmark.findOneAndDelete(key);
  if (removed) return ok(res, { bookmarked: false, bookmark: null }, { message: "Bookmark removed" });

  let bookmark;
  try {
    bookmark = await Bookmark.create(key);
  } catch (err) {
    // A concurrent toggle created it first: treat as bookmarked
    if (err.code !== 11000) throw err;
    bookmark = await Bookmark.findOne(key);
  }
  const [shaped] = await resolveBookmarks([bookmark.toObject()]);
  return ok(res, { bookmarked: true, bookmark: shaped }, { message: "Bookmarked" });
};

// DELETE /api/bookmarks/:id
exports.deleteBookmark = async (req, res) => {
  const id = idOr404(req.params.id, "Bookmark");
  const deleted = await Bookmark.findOneAndDelete({ _id: id, user: req.user._id });
  if (!deleted) return fail(res, 404, "Bookmark not found");
  return ok(res, null, { message: "Bookmark removed" });
};

exports.resolveBookmarks = resolveBookmarks;
