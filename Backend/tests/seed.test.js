const mongoose = require("mongoose");
const { api } = require("./helpers");
const { seed, DEMO_ACCOUNTS, DEMO_PASSWORD } = require("../src/seeders/seed");
const User = require("../src/models/User");
const DSATopic = require("../src/models/DSATopic");
const DSAQuestion = require("../src/models/DSAQuestion");
const InterviewCategory = require("../src/models/InterviewCategory");
const InterviewQuestion = require("../src/models/InterviewQuestion");
const LearningPath = require("../src/models/LearningPath");
const LearningTopic = require("../src/models/LearningTopic");
const PlacementResource = require("../src/models/PlacementResource");

const countAll = async () => {
  const out = {};
  for (const c of await mongoose.connection.db.collections()) out[c.collectionName] = await c.countDocuments();
  return out;
};

const DAY = 24 * 60 * 60 * 1000;

describe("seed()", () => {
  it("creates the contract's content and is idempotent", { timeout: 120000 }, async () => {
    await seed();
    const first = await countAll();
    await seed();
    const second = await countAll();
    expect(second).toEqual(first);

    // Topics/categories/paths match the contract exactly
    const topics = await DSATopic.find().sort({ order: 1 }).lean();
    expect(topics.map((t) => t.slug)).toEqual(["arrays", "strings", "linked-lists", "stacks", "queues", "searching", "sorting", "recursion", "trees", "bst", "graphs", "dp", "greedy", "hashing"]);
    expect(topics.map((t) => t.topicName)).toContain("Binary Search Trees");
    for (const t of topics) {
      const qs = await DSAQuestion.find({ topic: t._id }).lean();
      expect(qs.length).toBeGreaterThanOrEqual(3);
      expect(new Set(qs.map((q) => q.difficulty)).size).toBeGreaterThan(1);
      for (const q of qs) {
        expect(q.description.length).toBeGreaterThan(10);
        expect(q.solution.length).toBeGreaterThan(10);
      }
    }

    const cats = await InterviewCategory.find().sort({ order: 1 }).lean();
    expect(cats.map((c) => c.categoryName)).toEqual(["HTML", "CSS", "JavaScript", "React.js", "Node.js", "Express.js", "MongoDB", "SQL", "MERN Stack", "HR Interview", "Technical Interview"]);
    for (const c of cats) expect(await InterviewQuestion.countDocuments({ category: c._id })).toBeGreaterThanOrEqual(3);

    const paths = await LearningPath.find().sort({ order: 1 }).lean();
    expect(paths.map((p) => [p.language, p.slug])).toEqual([
      ["C", "c"],
      ["C++", "cpp"],
      ["Java", "java"],
      ["Python", "python"],
      ["JavaScript", "javascript"],
      ["React.js", "react"],
      ["SQL", "sql"],
    ]);
    for (const p of paths) {
      const lts = await LearningTopic.find({ path: p._id }).lean();
      expect(lts.length).toBeGreaterThanOrEqual(4);
      for (const t of lts) {
        expect(t.notes.length).toBeGreaterThan(20);
        expect(t.exercises.length).toBeGreaterThan(0);
      }
    }

    const resources = await PlacementResource.find().lean();
    expect(resources.length).toBeGreaterThanOrEqual(16);
    expect(resources.every((r) => r.isSample)).toBe(true);
    expect(new Set(resources.map((r) => r.category))).toEqual(new Set(PlacementResource.CATEGORIES));

    const samples = await User.find({ email: /@sample\.dev$/ }).lean();
    expect(samples.length).toBeGreaterThanOrEqual(12);
    expect(new Set(samples.map((u) => u.role))).toEqual(new Set(["student", "user"]));
    const oldest = Math.min(...samples.map((u) => new Date(u.createdAt).getTime()));
    expect(Date.now() - oldest).toBeGreaterThan(120 * DAY);
    expect(Date.now() - oldest).toBeLessThan(190 * DAY);
  });

  it("creates the 3 demo accounts that can log in, with populated dashboards", { timeout: 120000 }, async () => {
    await seed();
    expect(DEMO_ACCOUNTS.map((a) => a.email)).toEqual(["student@demo.dev", "user@demo.dev", "admin@demo.dev"]);

    const tokens = {};
    for (const a of DEMO_ACCOUNTS) {
      const res = await api().post("/api/auth/login").send({ email: a.email, password: DEMO_PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body.data.user).toMatchObject({ name: a.name, role: a.role, isActive: true });
      tokens[a.role] = { Authorization: `Bearer ${res.body.data.token}` };
    }

    const dash = (await api().get("/api/dashboard/student").set(tokens.student)).body.data;
    expect(dash.dsa.solved).toBeGreaterThan(0);
    expect(dash.interview.completed).toBeGreaterThan(0);
    expect(dash.learning.completed).toBeGreaterThan(0);
    expect(dash.resumeCompletion).toBeGreaterThan(0);
    expect(dash.placement.tracked).toBeGreaterThan(0);
    expect(dash.readiness).toBeGreaterThan(0);
    expect(dash.weeklyActivity.filter((d) => d.count > 0).length).toBeGreaterThan(2);
    expect(dash.recentActivity.length).toBe(10);

    const userDash = (await api().get("/api/dashboard/user").set(tokens.user)).body.data;
    expect(userDash.featuredResources).toHaveLength(4);
    expect(userDash.savedCount).toBeGreaterThan(0);

    const analytics = (await api().get("/api/admin/analytics").set(tokens.admin)).body.data;
    expect(analytics.monthlyGrowth.filter((m) => m.users > 0).length).toBeGreaterThanOrEqual(4);
    expect(analytics.moduleEngagement.every((m) => m.count > 0)).toBe(true);
    expect(analytics.dailyActivity.some((d) => d.count > 0)).toBe(true);
  });

  it("migrates data written by the legacy schema without deleting it", { timeout: 120000 }, async () => {
    const DSAProgress = require("../src/models/DSAProgress");
    const InterviewProgress = require("../src/models/InterviewProgress");
    const db = mongoose.connection.db;

    const legacyStudent = new mongoose.Types.ObjectId();
    const otherStudent = new mongoose.Types.ObjectId();
    await db.collection("users").insertMany([
      { _id: legacyStudent, name: "Old Student", email: "old@legacy.dev", password: "x", role: "student" },
      { name: "Old Employer", email: "emp@legacy.dev", password: "x", role: "employer" },
    ]);
    const [legacyQ, oddQ] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    await db.collection("dsaquestions").insertMany([
      { _id: legacyQ, title: "Reverse a String", description: "Reverse it", topic: "String", difficulty: "Easy", platform: "Practice" },
      { _id: oddQ, title: "Mystery", description: "d", topic: "Quantum", difficulty: "Easy" },
    ]);
    const legacyIq = new mongoose.Types.ObjectId();
    await db.collection("interviewquestions").insertOne({ _id: legacyIq, question: "What is React?", answer: "A UI library", category: "React", difficulty: "Easy" });
    // Old unique index keyed by `student` (would reject new rows that only have `user`)
    await db.collection("dsaprogresses").createIndex({ student: 1, question: 1 }, { unique: true });
    await db.collection("dsaprogresses").insertOne({ student: legacyStudent, question: legacyQ, status: "Solved", solvedAt: new Date() });
    await db.collection("interviewprogresses").createIndex({ student: 1, question: 1 }, { unique: true });
    await db.collection("interviewprogresses").insertOne({ student: legacyStudent, question: legacyIq, status: "Mastered" });

    const messages = [];
    await seed({ log: (m) => messages.push(m) });

    const indexes = (await db.collection("dsaprogresses").indexes()).map((i) => i.name);
    expect(indexes).not.toContain("student_1_question_1");
    expect(indexes).toContain("user_1_question_1");

    const dp = await DSAProgress.findOne({ question: legacyQ }).lean();
    expect(String(dp.user)).toBe(String(legacyStudent));
    expect(dp.completedAt).toBeInstanceOf(Date);
    const ip = await InterviewProgress.findOne({ question: legacyIq }).lean();
    expect(ip).toMatchObject({ completed: true });

    const strings = await DSATopic.findOne({ slug: "strings" }).lean();
    expect(String((await DSAQuestion.findById(legacyQ).lean()).topic)).toBe(String(strings._id));
    const react = await InterviewCategory.findOne({ slug: "react-js" }).lean();
    expect(String((await InterviewQuestion.findById(legacyIq).lean()).category)).toBe(String(react._id));
    // Unmappable data is kept and reported
    expect(await DSAQuestion.exists({ _id: oddQ })).not.toBeNull();
    expect(messages.some((m) => m.includes("Mystery"))).toBe(true);

    expect((await User.findOne({ email: "emp@legacy.dev" }).lean()).role).toBe("user");

    // Two different students can now progress on the same question
    await DSAProgress.create({ user: otherStudent, question: legacyQ, status: "Solved" });
    expect(await DSAProgress.countDocuments({ question: legacyQ })).toBe(2);
  });

  it("never deletes existing data", { timeout: 120000 }, async () => {
    const extra = await DSATopic.create({ topicName: "Custom Topic", slug: "custom", order: 99 });
    await seed();
    expect(await DSATopic.exists({ _id: extra._id })).not.toBeNull();
  });
});
