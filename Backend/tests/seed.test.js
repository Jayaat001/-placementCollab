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

describe("seed() v2 content", () => {
  const Job = require("../src/models/Job");
  const PracticeSet = require("../src/models/PracticeSet");
  const PracticeAttempt = require("../src/models/PracticeAttempt");
  const PlacementApplication = require("../src/models/PlacementApplication");
  const practiceData = require("../src/seeders/data/practice");
  const jobsData = require("../src/seeders/data/jobs");

  it("every practice answer key points at one of its options", () => {
    expect(practiceData.sets.length).toBeGreaterThanOrEqual(8);
    for (const s of practiceData.sets) {
      const qs = practiceData.toQuestions(s);
      expect(qs).toHaveLength(10);
      for (const q of qs) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options[q.answerIndex]).toBeDefined();
        expect(q.explanation.length).toBeGreaterThan(10);
      }
      // answers are not all in the same position
      expect(new Set(qs.map((q) => q.answerIndex)).size).toBeGreaterThan(1);
    }
    expect(() => practiceData.toQuestions({ slug: "x", questions: [{ question: "q", options: ["a", "b"], answer: "c" }] })).toThrow(/not one of its options/);
  });

  it("job data uses internship ctcLpa = monthly stipend * 12 / 100000", () => {
    for (const j of jobsData.jobs) {
      const m = /^₹([\d,]+)\/month$/.exec(j.ctc);
      if (m) expect(j.ctcLpa).toBeCloseTo((Number(m[1].replace(/,/g, "")) * 12) / 100000, 5);
    }
  });

  it("seeds jobs, practice sets and demo student activity idempotently", { timeout: 120000 }, async () => {
    const now = new Date();
    await seed({ now });
    await seed({ now: new Date(now.getTime() + 60000) });

    const jobs = await Job.find().lean();
    expect(jobs.length).toBeGreaterThanOrEqual(14);
    expect(jobs.every((j) => j.isSample)).toBe(true);
    expect(new Set(jobs.map((j) => j.type))).toEqual(new Set(Job.TYPES));
    expect(new Set(jobs.map((j) => j.workMode))).toEqual(new Set(Job.WORK_MODES));
    const closed = jobs.filter((j) => new Date(j.deadline) < new Date());
    expect(closed.length).toBeGreaterThanOrEqual(2);
    expect(closed.length).toBeLessThanOrEqual(3);
    const openDays = jobs.filter((j) => new Date(j.deadline) >= new Date()).map((j) => (new Date(j.deadline) - Date.now()) / DAY);
    expect(Math.min(...openDays)).toBeGreaterThan(2);
    expect(Math.max(...openDays)).toBeLessThan(46);
    for (const j of jobs) {
      expect(j.rounds.length).toBeGreaterThan(0);
      expect(j.skills.length).toBeGreaterThan(0);
      expect(j.responsibilities.length).toBeGreaterThan(0);
      expect(j.eligibility.branches.length).toBeGreaterThan(0);
      expect(j.ctc).toMatch(/^₹/);
    }

    const sets = await PracticeSet.find().lean();
    const byCat = (c) => sets.filter((s) => s.category === c).length;
    expect(byCat("aptitude")).toBeGreaterThanOrEqual(3);
    expect(byCat("reasoning")).toBeGreaterThanOrEqual(2);
    expect(byCat("verbal")).toBeGreaterThanOrEqual(2);
    expect(byCat("technical")).toBeGreaterThanOrEqual(1);

    const student = await User.findOne({ email: "student@demo.dev" }).lean();
    const apps = await PlacementApplication.find({ user: student._id, job: { $exists: true } }).lean();
    // v3: one application per pipeline stage the demo needs
    expect(apps).toHaveLength(5);
    expect(apps.map((a) => a.applicationStatus).sort()).toEqual(["Applied", "Interview", "Rejected", "Saved", "Shortlisted"]);
    for (const a of apps) {
      expect(a.timeline.length).toBeGreaterThan(0);
      expect(a.timeline.at(-1).status).toBe(a.applicationStatus);
      for (const t of a.timeline) expect(["student", "recruiter"]).toContain(t.by);
    }
    const attempts = await PracticeAttempt.find({ user: student._id }).lean();
    expect(attempts).toHaveLength(3);
    for (const a of attempts) expect(a.score).toBe(a.review.filter((r) => r.correct).length);

    // Through the API
    const login = await api().post("/api/auth/login").send({ email: "student@demo.dev", password: DEMO_PASSWORD });
    const auth = { Authorization: `Bearer ${login.body.data.token}` };
    const dash = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(dash.practice.attempts).toBe(3);
    expect(dash.upcomingDeadlines).toHaveLength(4);
    expect(dash.placement.tracked).toBeGreaterThanOrEqual(3);
    const tracker = (await api().get("/api/placement/applications").set(auth)).body.data;
    expect(tracker.filter((a) => a.job).length).toBe(apps.length);
    const list = (await api().get("/api/jobs?status=all&limit=100").set(auth)).body;
    expect(list.meta.total).toBe(jobs.length);
    expect(list.data.some((j) => j.applicantCount > 1)).toBe(true);

    const userLogin = await api().post("/api/auth/login").send({ email: "user@demo.dev", password: DEMO_PASSWORD });
    const userDash = (await api().get("/api/dashboard/user").set({ Authorization: `Bearer ${userLogin.body.data.token}` })).body.data;
    expect(userDash.latestJobs).toHaveLength(4);
  });

  it("does not add demo applications/attempts when the student already has some", { timeout: 120000 }, async () => {
    await seed();
    const student = await User.findOne({ email: "student@demo.dev" }).lean();
    await PracticeAttempt.deleteMany({ user: student._id, createdAt: { $lt: new Date(Date.now() - 2 * DAY) } });
    const left = await PracticeAttempt.countDocuments({ user: student._id });
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThan(3);
    await seed();
    expect(await PracticeAttempt.countDocuments({ user: student._id })).toBe(left);
  });

  it("replaces the v1 non-partial {user, resource} index so a student can track several jobs", { timeout: 120000 }, async () => {
    const db = mongoose.connection.db;
    const coll = db.collection("placementapplications");
    await PlacementApplication.createIndexes();
    await coll.dropIndex("user_resource_unique");
    await coll.createIndex({ user: 1, resource: 1 }, { unique: true, name: "user_1_resource_1" });
    const legacyUser = new mongoose.Types.ObjectId();
    const legacyResource = new mongoose.Types.ObjectId();
    await coll.insertOne({ user: legacyUser, resource: legacyResource, applicationStatus: "Applied", notes: "", createdAt: new Date() });

    const messages = [];
    await seed({ log: (m) => messages.push(m) });

    const indexes = await coll.indexes();
    expect(indexes.map((i) => i.name)).not.toContain("user_1_resource_1");
    expect(indexes.find((i) => i.name === "user_resource_unique").partialFilterExpression).toBeDefined();
    expect(messages.some((m) => m.includes("user_1_resource_1"))).toBe(true);

    // legacy row kept and given a timeline
    const legacy = await PlacementApplication.findOne({ user: legacyUser }).lean();
    expect(legacy.timeline).toEqual([{ status: "Applied", at: expect.any(Date), by: "student" }]);

    const [j1, j2] = await Job.find().limit(2).lean();
    await PlacementApplication.create({ user: legacyUser, job: j1._id });
    await PlacementApplication.create({ user: legacyUser, job: j2._id });
    expect(await PlacementApplication.countDocuments({ user: legacyUser })).toBe(3);
  });
});

describe("seed() v3 application workflow", () => {
  const Job = require("../src/models/Job");
  const PlacementApplication = require("../src/models/PlacementApplication");
  const Activity = require("../src/models/Activity");
  const wf = require("../src/utils/applicationWorkflow");

  // Replays a timeline through the workflow module: every seeded story must be reachable
  const assertValidStory = (app, job) => {
    const [first, ...rest] = app.timeline;
    expect(wf.studentCreate(first.status === "Applied" ? "apply" : "save").status).toBe(first.status);
    let status = first.status;
    let currentRound = null;
    const seen = [first];
    for (const t of rest) {
      if (t.by === "student") {
        const r = wf.studentAction(status, t.status === "Applied" ? "apply" : "withdraw");
        expect(r).toMatchObject({ ok: true, status: t.status });
      } else {
        const r = wf.recruiterTransition({
          current: status,
          next: t.status,
          round: t.status === "Interview" || (t.status === "Rejected" && Number.isInteger(t.round)) ? t.round : undefined,
          currentRound,
          roundsCount: job.rounds.length,
          previous: wf.previousStatus(seen, status),
        });
        expect(r).toMatchObject({ ok: true, status: t.status });
        currentRound = r.currentRound;
        expect(t.message).toMatch(/\(sample\)$/);
      }
      status = t.status;
      seen.push(t);
    }
    expect(status).toBe(app.applicationStatus);
    expect(currentRound).toBe(app.currentRound);
  };

  const snapshot = async () =>
    JSON.stringify(await PlacementApplication.find().sort({ _id: 1 }).lean()) + (await Activity.countDocuments());

  const tokenFor = async (email) => {
    const res = await api().post("/api/auth/login").send({ email, password: DEMO_PASSWORD });
    return { Authorization: `Bearer ${res.body.data.token}` };
  };

  it("gives the demo student every pipeline stage and sample students a spread, idempotently", { timeout: 120000 }, async () => {
    const now = new Date();
    await seed({ now });
    const first = await snapshot();
    await seed({ now: new Date(now.getTime() + 60000) });
    expect(await snapshot()).toBe(first);

    const student = await User.findOne({ email: "student@demo.dev" }).lean();
    const apps = await PlacementApplication.find({ user: student._id, job: { $exists: true } }).populate("job").lean();
    const byStatus = Object.fromEntries(apps.map((a) => [a.applicationStatus, a]));
    expect(Object.keys(byStatus).sort()).toEqual(["Applied", "Interview", "Rejected", "Saved", "Shortlisted"]);
    expect(byStatus.Interview.currentRound).toBeGreaterThanOrEqual(1);
    const ivMessages = byStatus.Interview.timeline.filter((t) => t.by === "recruiter" && t.message);
    expect(ivMessages.length).toBeGreaterThanOrEqual(3);
    expect(byStatus.Interview.timeline.at(-1)).toMatchObject({
      round: byStatus.Interview.currentRound,
      roundName: byStatus.Interview.job.rounds[byStatus.Interview.currentRound],
    });
    expect(new Date(byStatus.Saved.job.deadline) > now).toBe(true);
    for (const a of apps) assertValidStory(a, a.job);

    const samples = await User.find({ email: /@sample\.dev$/, role: "student" }).lean();
    const sampleApps = await PlacementApplication.find({ user: { $in: samples.map((u) => u._id) } }).populate("job").lean();
    expect(new Set(sampleApps.map((a) => a.applicationStatus)).size).toBeGreaterThanOrEqual(5);
    for (const a of sampleApps) assertValidStory(a, a.job);

    // Through the API
    const adminAuth = await tokenFor("admin@demo.dev");
    const pipeline = (await api().get("/api/admin/applications?limit=100").set(adminAuth)).body;
    expect(pipeline.meta.total).toBeGreaterThan(10);
    expect(new Set(pipeline.data.map((a) => a.applicationStatus))).toEqual(new Set(["Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"]));

    const studentAuth = await tokenFor("student@demo.dev");
    const updates = (await api().get("/api/placement/updates").set(studentAuth)).body.data;
    expect(updates.length).toBeGreaterThan(3);
    expect(updates.every((u) => u.message && u.message.endsWith("(sample)"))).toBe(true);
    const dash = (await api().get("/api/dashboard/student").set(studentAuth)).body.data;
    expect(dash.recentUpdates).toHaveLength(5);
    expect(dash.nextSteps[0].label).toMatch(/^Prepare for .+ at Northwind Systems$/);
    expect(dash.nextSteps.some((s) => /^Apply to Nimbusfield Cloud — closes in \d days?$/.test(s.label))).toBe(true);
    expect(dash.nextSteps.length).toBeLessThanOrEqual(4);
  });

  it("upgrades a v2 database in place: rewrites demo rows, backfills by/currentRound elsewhere, never deletes", { timeout: 120000 }, async () => {
    await seed();
    const student = await User.findOne({ email: "student@demo.dev" }).lean();
    const coll = PlacementApplication.collection;
    const jobOf = (company) => Job.findOne({ company }).lean();
    const [northwind, lanternstone, saffron, harbor, bayleaf] = await Promise.all(
      ["Northwind Systems", "Lanternstone Fintech", "Saffron Retail Tech", "Harbor Bay Systems", "Bayleaf Logistics"].map(jobOf)
    );

    // Recreate the v2 state: the demo student's 4 v2 rows (no by, no currentRound, no recruiter history)
    await coll.deleteMany({ user: student._id });
    await Activity.deleteMany({ user: student._id, activityType: "application_updated" });
    const t = (status, d) => ({ status, at: new Date(Date.now() - d * DAY) });
    const row = (j, applicationStatus, notes, timeline) => ({ user: student._id, job: j._id, applicationStatus, notes, timeline, createdAt: new Date(), updatedAt: new Date() });
    await coll.insertMany([
      row(northwind, "Interview", "v2 note", [t("Saved", 9), t("Applied", 8), t("Interview", 2)]),
      row(lanternstone, "Applied", "", [t("Saved", 6), t("Applied", 5)]),
      row(saffron, "Saved", "keep me", [t("Saved", 1)]),
      row(harbor, "Rejected", "", [t("Saved", 20), t("Applied", 19), t("Rejected", 4)]),
    ]);
    // A real (non-demo, non-sample) student's v2 row: only the by/currentRound backfill may touch it
    const real = new mongoose.Types.ObjectId();
    await User.collection.insertOne({ _id: real, name: "Real Student", email: "real@college.dev", password: "x", role: "student", isActive: true, avatar: "" });
    await coll.insertOne({ user: real, job: bayleaf._id, applicationStatus: "Interview", notes: "", timeline: [t("Applied", 5), t("Interview", 1)], createdAt: new Date(), updatedAt: new Date() });

    await seed();

    const apps = await PlacementApplication.find({ user: student._id }).populate("job").lean();
    const byCompany = Object.fromEntries(apps.map((a) => [a.job.company, a]));
    // one row per job (no duplicates): the 4 v2 rows are kept, Bluepeak/Nimbusfield are added
    expect(apps).toHaveLength(6);
    expect(new Set(apps.map((a) => String(a.job._id))).size).toBe(6);
    expect(byCompany["Northwind Systems"]).toMatchObject({ applicationStatus: "Interview", notes: "v2 note" });
    expect(byCompany["Northwind Systems"].currentRound).toBeGreaterThanOrEqual(1);
    expect(byCompany["Lanternstone Fintech"].applicationStatus).toBe("Shortlisted");
    expect(byCompany["Harbor Bay Systems"].applicationStatus).toBe("Rejected");
    expect(byCompany["Saffron Retail Tech"]).toMatchObject({ applicationStatus: "Saved", notes: "keep me", timeline: [{ status: "Saved", by: "student" }] });
    expect(new Set(apps.map((a) => a.applicationStatus))).toEqual(new Set(["Saved", "Applied", "Shortlisted", "Interview", "Rejected"]));
    for (const a of apps) for (const e of a.timeline) expect(e.by).toBeDefined();

    const realRow = await PlacementApplication.findOne({ user: real }).lean();
    expect(realRow).toMatchObject({ applicationStatus: "Interview", currentRound: 0 });
    expect(realRow.timeline.map((e) => [e.status, e.by])).toEqual([
      ["Applied", "student"],
      ["Interview", "recruiter"],
    ]);
    expect(realRow.timeline.some((e) => e.message)).toBe(false);

    // Re-running changes nothing
    const before = await snapshot();
    await seed();
    expect(await snapshot()).toBe(before);
  });

  it("does not rewrite the demo student's rows once a recruiter has acted on them", { timeout: 120000 }, async () => {
    await seed();
    const student = await User.findOne({ email: "student@demo.dev" }).lean();
    const applied = await PlacementApplication.findOne({ user: student._id, applicationStatus: "Applied" }).lean();
    await Activity.deleteMany({ user: student._id, activityType: "application_updated" });
    const res = await api().patch(`/api/admin/applications/${applied._id}`).set(await tokenFor("admin@demo.dev")).send({ applicationStatus: "Rejected" });
    expect(res.status).toBe(200);
    await seed();
    expect((await PlacementApplication.findById(applied._id).lean()).applicationStatus).toBe("Rejected");
  });
});
