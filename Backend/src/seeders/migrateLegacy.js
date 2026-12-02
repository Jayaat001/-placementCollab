/**
 * Non-destructive migration of data written by the pre-contract schema.
 * It never deletes documents: it renames fields, converts values and drops
 * indexes that no longer match the schema (for example the old unique
 * {student, question} progress index, which would otherwise reject new rows).
 * Every step is a no-op on a clean database.
 */
const User = require("../models/User");
const DSAProgress = require("../models/DSAProgress");
const DSAQuestion = require("../models/DSAQuestion");
const InterviewProgress = require("../models/InterviewProgress");
const InterviewQuestion = require("../models/InterviewQuestion");
const PlacementApplication = require("../models/PlacementApplication");

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Old free-text values -> new slugs
const LEGACY_DSA_TOPICS = {
  array: "arrays",
  string: "strings",
  linkedlist: "linked-lists",
  stack: "stacks",
  queue: "queues",
  search: "searching",
  binarysearch: "searching",
  sort: "sorting",
  tree: "trees",
  binarytree: "trees",
  binarysearchtree: "bst",
  graph: "graphs",
  dynamicprogramming: "dp",
  greedy: "greedy",
  hash: "hashing",
  hashmap: "hashing",
  hashtable: "hashing",
};
const LEGACY_INTERVIEW_CATEGORIES = {
  react: "react-js",
  reactjs: "react-js",
  node: "node-js",
  nodejs: "node-js",
  express: "express-js",
  expressjs: "express-js",
  hr: "hr-interview",
  dsa: "technical-interview",
  general: "technical-interview",
  technical: "technical-interview",
  mern: "mern-stack",
};

// Drop indexes that exist in MongoDB but not in the schema (before renaming fields)
async function dropStaleIndexes(models, log) {
  for (const M of models) {
    try {
      const { toDrop } = await M.diffIndexes();
      for (const name of toDrop) {
        await M.collection.dropIndex(name);
        log(`Dropped stale index ${M.collection.collectionName}.${name}`);
      }
    } catch (err) {
      // Collection does not exist yet: nothing to do
      if (err.codeName !== "NamespaceNotFound" && err.code !== 26) log(`Index check skipped for ${M.modelName}: ${err.message}`);
    }
  }
}

// v1 had a NON-partial unique {user, resource} index. Job applications have no resource,
// so a second job application by the same user would collide on it. Drop it explicitly
// (dropStaleIndexes usually catches it too) so the partial indexes can be built.
async function dropLegacyApplicationIndex(log) {
  let indexes;
  try {
    indexes = await PlacementApplication.collection.indexes();
  } catch (err) {
    if (err.codeName === "NamespaceNotFound" || err.code === 26) return;
    throw err;
  }
  for (const idx of indexes) {
    const keys = Object.keys(idx.key || {});
    if (keys.length === 2 && keys[0] === "user" && keys[1] === "resource" && !idx.partialFilterExpression) {
      await PlacementApplication.collection.dropIndex(idx.name);
      log(`Dropped legacy non-partial index placementapplications.${idx.name}`);
    }
  }
}

// Field renames / value conversions that do not depend on seeded content
async function migrateFields(log) {
  const changed = [];
  const run = async (label, promise) => {
    const r = await promise;
    if (r.modifiedCount) changed.push(`${label}: ${r.modifiedCount}`);
  };

  await run("employer users -> user", User.collection.updateMany({ role: "employer" }, { $set: { role: "user" } }));
  await run("users without isActive", User.collection.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } }));
  await run("users without avatar", User.collection.updateMany({ avatar: { $exists: false } }, { $set: { avatar: "" } }));

  await run("dsa progress student -> user", DSAProgress.collection.updateMany({ student: { $exists: true }, user: { $exists: false } }, { $rename: { student: "user" } }));
  await run("dsa progress solvedAt -> completedAt", DSAProgress.collection.updateMany({ solvedAt: { $exists: true }, completedAt: { $exists: false } }, { $rename: { solvedAt: "completedAt" } }));

  await run("interview progress student -> user", InterviewProgress.collection.updateMany({ student: { $exists: true }, user: { $exists: false } }, { $rename: { student: "user" } }));
  await run(
    "interview progress status -> completed",
    InterviewProgress.collection.updateMany({ completed: { $exists: false }, status: { $in: ["Practiced", "Mastered"] } }, { $set: { completed: true } })
  );
  await run("interview progress default completed", InterviewProgress.collection.updateMany({ completed: { $exists: false } }, { $set: { completed: false } }));

  // v2: tracker rows get a timeline; seed legacy rows with their current status
  await run(
    "applications without timeline",
    PlacementApplication.collection.updateMany({ timeline: { $exists: false } }, [
      { $set: { timeline: [{ status: "$applicationStatus", at: { $ifNull: ["$createdAt", "$$NOW"] } }] } },
    ])
  );

  // v3: every timeline entry records who made it. Entries without `by` get "student" for the
  // statuses a student causes (Saved, Applied, Withdrawn) and "recruiter" otherwise.
  await run(
    "timeline entries without by",
    PlacementApplication.collection.updateMany({ timeline: { $elemMatch: { by: { $exists: false } } } }, [
      {
        $set: {
          timeline: {
            $map: {
              input: "$timeline",
              as: "t",
              in: {
                $cond: [
                  { $eq: [{ $type: "$$t.by" }, "missing"] },
                  {
                    $mergeObjects: [
                      "$$t",
                      { by: { $cond: [{ $in: ["$$t.status", ["Saved", "Applied", "Withdrawn"]] }, "student", "recruiter"] } },
                    ],
                  },
                  "$$t",
                ],
              },
            },
          },
        },
      },
    ])
  );
  // v3: job rows already in Interview start at the first round
  await run(
    "interview applications without currentRound",
    PlacementApplication.collection.updateMany(
      { job: { $type: "objectId" }, applicationStatus: "Interview", $or: [{ currentRound: { $exists: false } }, { currentRound: null }] },
      { $set: { currentRound: 0 } }
    )
  );

  if (changed.length) log(`Legacy fields migrated (${changed.join(", ")})`);
}

// Converts string topic/category values into ObjectId refs, once topics/categories exist
async function migrateRefs({ topicBySlug, categoryBySlug }, log) {
  const resolve = (value, legacyMap, bySlug, extra) => {
    const n = norm(value);
    const slug = legacyMap[n] || legacyMap[n.replace(/s$/, "")];
    if (slug && bySlug.has(slug)) return bySlug.get(slug);
    for (const [s, doc] of bySlug) {
      if (norm(s) === n || norm(extra(doc)) === n || norm(s) === `${n}s`) return doc;
    }
    return null;
  };

  const unresolved = [];
  const legacyQs = await DSAQuestion.collection.find({ topic: { $type: "string" } }).toArray();
  for (const q of legacyQs) {
    const topic = resolve(q.topic, LEGACY_DSA_TOPICS, topicBySlug, (d) => d.topicName);
    if (topic) await DSAQuestion.collection.updateOne({ _id: q._id }, { $set: { topic: topic._id } });
    else unresolved.push(`DSA "${q.title}" (topic "${q.topic}")`);
  }

  const legacyIqs = await InterviewQuestion.collection.find({ category: { $type: "string" } }).toArray();
  for (const q of legacyIqs) {
    const cat = resolve(q.category, LEGACY_INTERVIEW_CATEGORIES, categoryBySlug, (d) => d.categoryName);
    if (cat) await InterviewQuestion.collection.updateOne({ _id: q._id }, { $set: { category: cat._id } });
    else unresolved.push(`Interview "${q.question}" (category "${q.category}")`);
  }

  const fixed = legacyQs.length + legacyIqs.length - unresolved.length;
  if (fixed) log(`Legacy question refs converted: ${fixed}`);
  if (unresolved.length) log(`WARNING: could not map ${unresolved.length} legacy question(s): ${unresolved.join("; ")}`);
}

module.exports = { dropStaleIndexes, dropLegacyApplicationIndex, migrateFields, migrateRefs };
