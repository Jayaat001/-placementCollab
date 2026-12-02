const { api, loginAs, createUser, makeTopic, makeDSAQuestion, makeCategory, makeInterviewQuestion, makeLearningTopic, makeResource, validResume } = require("./helpers");
const User = require("../src/models/User");
const StudentProfile = require("../src/models/StudentProfile");
const DSAProgress = require("../src/models/DSAProgress");
const InterviewProgress = require("../src/models/InterviewProgress");
const LearningProgress = require("../src/models/LearningProgress");
const Bookmark = require("../src/models/Bookmark");
const Resume = require("../src/models/Resume");
const PlacementApplication = require("../src/models/PlacementApplication");
const Activity = require("../src/models/Activity");
const DSATopic = require("../src/models/DSATopic");
const DSAQuestion = require("../src/models/DSAQuestion");

const DAY = 24 * 60 * 60 * 1000;

describe("admin access control", () => {
  const paths = ["/api/admin/overview", "/api/admin/analytics", "/api/admin/users", "/api/admin/students", "/api/admin/dsa/topics", "/api/admin/learning/topics"];

  it.each(paths)("GET %s → 401 without token, 403 for student and user", async (path) => {
    expect((await api().get(path)).status).toBe(401);
    for (const role of ["student", "user"]) {
      const { auth } = await loginAs(role);
      expect((await api().get(path).set(auth)).status).toBe(403);
    }
  });
});

describe("GET /api/admin/overview", () => {
  it("returns platform counts", async () => {
    const { auth } = await loginAs("admin");
    await createUser({ role: "student" });
    await createUser({ role: "student", isActive: false });
    await createUser({ role: "user" });
    await makeDSAQuestion();
    await makeInterviewQuestion();
    await makeResource();
    await makeLearningTopic();
    const student = await loginAs("student");
    await api().post("/api/resumes").set(student.auth).send(validResume());

    const res = await api().get("/api/admin/overview").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      totalUsers: 5,
      totalStudents: 3,
      totalGeneralUsers: 1,
      totalAdmins: 1,
      activeUsers: 4,
      dsaQuestions: 1,
      interviewQuestions: 1,
      resumes: 1,
      placementResources: 1,
      learningTopics: 1,
      jobs: 0,
      openJobs: 0,
      applications: 0,
      practiceSets: 0,
      practiceAttempts: 0,
      applicationsByStatus: { Applied: 0, Shortlisted: 0, Interview: 0, Selected: 0, Rejected: 0, Withdrawn: 0 },
    });
  });
});

describe("GET /api/admin/analytics", () => {
  it("returns zero-filled monthly growth, module engagement, daily and resume activity", async () => {
    const { user: admin, auth } = await loginAs("admin");
    const now = new Date();
    const thisMonth = now.toISOString().slice(0, 7);
    const twoMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 15));
    const s = await createUser({ role: "student" });
    // createdAt is immutable in Mongoose, so backdate through the raw driver
    await User.collection.updateOne({ _id: s.user._id }, { $set: { createdAt: twoMonthsAgo } });
    await createUser({ role: "user" });

    await Activity.create([
      { user: admin._id, activityType: "dsa_solved" },
      { user: admin._id, activityType: "dsa_solved", timestamp: new Date(Date.now() - 2 * DAY) },
      { user: admin._id, activityType: "resume_saved" },
      { user: admin._id, activityType: "placement_updated" },
      { user: admin._id, activityType: "login" },
    ]);

    const res = await api().get("/api/admin/analytics").set(auth);
    expect(res.status).toBe(200);
    const d = res.body.data;

    expect(d.monthlyGrowth).toHaveLength(6);
    expect(d.monthlyGrowth[5]).toEqual({ month: thisMonth, users: 2, students: 0 }); // admin + user created now
    expect(d.monthlyGrowth[3]).toEqual({ month: twoMonthsAgo.toISOString().slice(0, 7), users: 1, students: 1 });
    expect(d.monthlyGrowth[0].users).toBe(0);

    expect(d.moduleEngagement).toEqual([
      { module: "DSA", count: 2 },
      { module: "Interview", count: 0 },
      { module: "Resume", count: 1 },
      { module: "Learning", count: 0 },
      { module: "Placement", count: 1 },
      { module: "Practice", count: 0 },
    ]);

    expect(d.dailyActivity).toHaveLength(30);
    expect(d.dailyActivity[29]).toEqual({ date: now.toISOString().slice(0, 10), count: 3 });
    expect(d.dailyActivity[27].count).toBe(1);
    expect(d.dailyActivity.reduce((s2, x) => s2 + x.count, 0)).toBe(4);

    expect(d.resumeActivity).toHaveLength(6);
    expect(d.resumeActivity[5]).toEqual({ month: thisMonth, count: 1 });
  });
});

describe("admin users", () => {
  it("lists paginated users filtered by role and q", async () => {
    const { auth } = await loginAs("admin");
    await createUser({ role: "student", name: "Asha Rao", email: "asha@x.dev" });
    await createUser({ role: "user", name: "Ravi", email: "ravi@x.dev" });

    let res = await api().get("/api/admin/users?limit=2").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ total: 3, page: 1, limit: 2 });
    expect(Object.keys(res.body.data[0]).sort()).toEqual(["_id", "avatar", "createdAt", "email", "isActive", "name", "role"]);

    res = await api().get("/api/admin/users?role=user").set(auth);
    expect(res.body.data.map((u) => u.email)).toEqual(["ravi@x.dev"]);
    res = await api().get("/api/admin/users?q=ASHA").set(auth);
    expect(res.body.data.map((u) => u.name)).toEqual(["Asha Rao"]);
    res = await api().get("/api/admin/users?q=x.dev").set(auth);
    expect(res.body.meta.total).toBe(2);
    expect((await api().get("/api/admin/users?role=employer").set(auth)).status).toBe(400);
  });

  it("creates users of any role, validates and rejects duplicates", async () => {
    const { auth } = await loginAs("admin");
    const res = await api().post("/api/admin/users").set(auth).send({ name: "New Admin", email: "NA@x.dev", password: "secret1", role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: "New Admin", email: "na@x.dev", role: "admin", isActive: true });
    const login = await api().post("/api/auth/login").send({ email: "na@x.dev", password: "secret1" });
    expect(login.status).toBe(200);

    expect((await api().post("/api/admin/users").set(auth).send({ name: "Dup", email: "na@x.dev", password: "secret1", role: "user" })).status).toBe(409);
    const bad = await api().post("/api/admin/users").set(auth).send({ name: "", email: "bad", password: "1", role: "employer" });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.errors).sort()).toEqual(["email", "name", "password", "role"]);
  });

  it("updates name, role and isActive of another user", async () => {
    const { auth } = await loginAs("admin");
    const { user } = await createUser({ role: "student" });
    const res = await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ name: "Renamed", role: "user", isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: "Renamed", role: "user", isActive: false });
    expect((await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ role: "employer" })).status).toBe(400);
    expect((await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ isActive: "no" })).status).toBe(400);
    expect((await api().patch("/api/admin/users/64b000000000000000000000").set(auth).send({ name: "x" })).status).toBe(404);
  });

  it("a deactivated user can no longer use their token", async () => {
    const { auth } = await loginAs("admin");
    const victim = await loginAs("student");
    await api().patch(`/api/admin/users/${victim.user._id}`).set(auth).send({ isActive: false });
    expect((await api().get("/api/auth/me").set(victim.auth)).status).toBe(401);
  });

  it("protects the admin from changing own role, deactivating or deleting self", async () => {
    const { user, auth } = await loginAs("admin");
    expect((await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ role: "student" })).status).toBe(400);
    expect((await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ isActive: false })).status).toBe(400);
    expect((await api().delete(`/api/admin/users/${user._id}`).set(auth)).status).toBe(400);
    // Harmless self-edits are still allowed
    const ok = await api().patch(`/api/admin/users/${user._id}`).set(auth).send({ name: "Still Admin", role: "admin", isActive: true });
    expect(ok.status).toBe(200);
    const me = await User.findById(user._id);
    expect(me).toMatchObject({ role: "admin", isActive: true, name: "Still Admin" });
  });

  it("deleting a user cascades to all of their data", async () => {
    const { auth } = await loginAs("admin");
    const victim = await loginAs("student");
    const bystander = await loginAs("student");
    const q = await makeDSAQuestion();
    const iq = await makeInterviewQuestion();
    const lt = await makeLearningTopic();
    const r = await makeResource();
    for (const s of [victim, bystander]) {
      await api().get("/api/profile/me").set(s.auth);
      await api().put(`/api/dsa/progress/${q._id}`).set(s.auth).send({ status: "Solved" });
      await api().put(`/api/interview/progress/${iq._id}`).set(s.auth).send({ completed: true });
      await api().put(`/api/learning/progress/${lt._id}`).set(s.auth).send({ completed: true });
      await api().post("/api/bookmarks/toggle").set(s.auth).send({ resourceType: "dsa", resourceId: String(q._id) });
      await api().post("/api/resumes").set(s.auth).send(validResume());
      await api().post("/api/placement/applications").set(s.auth).send({ resourceId: String(r._id) });
    }

    const res = await api().delete(`/api/admin/users/${victim.user._id}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeNull();
    const uid = victim.user._id;
    for (const M of [StudentProfile, DSAProgress, InterviewProgress, LearningProgress, Bookmark, Resume, PlacementApplication, Activity]) {
      expect(await M.countDocuments({ user: uid })).toBe(0);
      expect(await M.countDocuments({ user: bystander.user._id })).toBeGreaterThan(0);
    }
    expect(await User.exists({ _id: uid })).toBeNull();
    expect((await api().delete(`/api/admin/users/${uid}`).set(auth)).status).toBe(404);
  });
});

describe("GET /api/admin/students", () => {
  it("returns students with progress counts", async () => {
    const { auth } = await loginAs("admin");
    const s = await loginAs("student");
    await createUser({ role: "user" });
    const q = await makeDSAQuestion();
    const q2 = await makeDSAQuestion();
    const iq = await makeInterviewQuestion();
    const lt = await makeLearningTopic();
    await api().put(`/api/dsa/progress/${q._id}`).set(s.auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${q2._id}`).set(s.auth).send({ status: "Attempted" });
    await api().put(`/api/interview/progress/${iq._id}`).set(s.auth).send({ completed: true });
    await api().put(`/api/learning/progress/${lt._id}`).set(s.auth).send({ completed: true });
    await api().post("/api/resumes").set(s.auth).send(validResume());
    await api().post("/api/resumes").set(s.auth).send(validResume());

    const res = await api().get("/api/admin/students").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ total: 1, page: 1, limit: 20 });
    expect(res.body.data[0]).toEqual({
      _id: String(s.user._id),
      name: s.user.name,
      email: s.user.email,
      isActive: true,
      createdAt: expect.any(String),
      dsaSolved: 1,
      interviewCompleted: 1,
      learningCompleted: 1,
      resumeCount: 2,
    });
    expect((await api().get("/api/admin/students?q=nomatch").set(auth)).body.data).toEqual([]);
  });
});

describe("admin content CRUD", () => {
  let auth;
  beforeEach(async () => {
    ({ auth } = await loginAs("admin"));
  });

  it("DSA topics: create (auto slug), list with q, update, delete blocked while it has questions", async () => {
    const created = await api().post("/api/admin/dsa/topics").set(auth).send({ topicName: "Bit Manipulation", description: "bits", order: 15 });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ topicName: "Bit Manipulation", slug: "bit-manipulation", totalQuestions: 0 });
    const id = created.body.data._id;

    const list = await api().get("/api/admin/dsa/topics?q=bit").set(auth);
    expect(list.body.meta.total).toBe(1);

    const upd = await api().put(`/api/admin/dsa/topics/${id}`).set(auth).send({ description: "Bitwise tricks" });
    expect(upd.status).toBe(200);
    expect(upd.body.data.description).toBe("Bitwise tricks");

    expect((await api().post("/api/admin/dsa/topics").set(auth).send({ topicName: "Bit Manipulation" })).status).toBe(409);
    expect((await api().post("/api/admin/dsa/topics").set(auth).send({})).status).toBe(400);

    await makeDSAQuestion({ topic: id });
    const blocked = await api().delete(`/api/admin/dsa/topics/${id}`).set(auth);
    expect(blocked.status).toBe(400);
    await DSAQuestion.deleteMany({ topic: id });
    expect((await api().delete(`/api/admin/dsa/topics/${id}`).set(auth)).status).toBe(200);
    expect(await DSATopic.countDocuments()).toBe(0);
    expect((await api().put(`/api/admin/dsa/topics/${id}`).set(auth).send({ order: 1 })).status).toBe(404);
  });

  it("DSA questions: validates topic, filters, and cascades progress + bookmarks on delete", async () => {
    const topic = await makeTopic();
    const bad = await api().post("/api/admin/dsa/questions").set(auth).send({ topic: "64b000000000000000000000", title: "X", description: "d", difficulty: "Easy" });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.topic).toBeDefined();
    const invalid = await api().post("/api/admin/dsa/questions").set(auth).send({ topic: String(topic._id), title: "X", description: "d", difficulty: "Extreme" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors.difficulty).toBeDefined();

    const res = await api()
      .post("/api/admin/dsa/questions")
      .set(auth)
      .send({ topic: String(topic._id), title: "Reverse Bits", description: "d", difficulty: "Easy", solution: "s", tags: ["bits"] });
    expect(res.status).toBe(201);
    expect(res.body.data.topic).toEqual({ _id: String(topic._id), topicName: topic.topicName, slug: topic.slug });
    const qid = res.body.data._id;

    await makeDSAQuestion({ difficulty: "Hard" });
    expect((await api().get(`/api/admin/dsa/questions?topic=${topic._id}`).set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/dsa/questions?difficulty=Hard").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/dsa/questions?q=reverse").set(auth)).body.meta.total).toBe(1);

    const upd = await api().put(`/api/admin/dsa/questions/${qid}`).set(auth).send({ difficulty: "Medium" });
    expect(upd.body.data.difficulty).toBe("Medium");

    const s = await loginAs("student");
    await api().put(`/api/dsa/progress/${qid}`).set(s.auth).send({ status: "Solved" });
    await api().post("/api/bookmarks/toggle").set(s.auth).send({ resourceType: "dsa", resourceId: qid });
    expect(await DSAProgress.countDocuments({ question: qid })).toBe(1);

    expect((await api().delete(`/api/admin/dsa/questions/${qid}`).set(auth)).status).toBe(200);
    expect(await DSAProgress.countDocuments({ question: qid })).toBe(0);
    expect(await Bookmark.countDocuments({ resourceId: qid })).toBe(0);
  });

  it("interview categories and questions", async () => {
    const cat = await api().post("/api/admin/interview/categories").set(auth).send({ categoryName: "System Design" });
    expect(cat.status).toBe(201);
    expect(cat.body.data).toMatchObject({ slug: "system-design", totalQuestions: 0 });

    const q = await api().post("/api/admin/interview/questions").set(auth).send({ category: cat.body.data._id, question: "Design a URL shortener", answer: "Hashing + DB", difficulty: "Hard" });
    expect(q.status).toBe(201);
    expect(q.body.data.category.categoryName).toBe("System Design");
    expect((await api().get(`/api/admin/interview/questions?category=${cat.body.data._id}&difficulty=Hard`).set(auth)).body.meta.total).toBe(1);
    expect((await api().post("/api/admin/interview/questions").set(auth).send({ question: "No category", answer: "a" })).status).toBe(400);

    expect((await api().delete(`/api/admin/interview/categories/${cat.body.data._id}`).set(auth)).status).toBe(400);

    const s = await loginAs("student");
    await api().put(`/api/interview/progress/${q.body.data._id}`).set(s.auth).send({ completed: true });
    expect((await api().delete(`/api/admin/interview/questions/${q.body.data._id}`).set(auth)).status).toBe(200);
    expect(await InterviewProgress.countDocuments()).toBe(0);
    expect((await api().delete(`/api/admin/interview/categories/${cat.body.data._id}`).set(auth)).status).toBe(200);
  });

  it("placement resources: CRUD, category filter, delete cascades applications and bookmarks", async () => {
    const res = await api().post("/api/admin/placement-resources").set(auth).send({ companyName: "Zoho", role: "MTS", description: "d", category: "company" });
    expect(res.status).toBe(201);
    expect(res.body.data.isSample).toBe(true);
    const id = res.body.data._id;
    expect((await api().post("/api/admin/placement-resources").set(auth).send({ companyName: "X", role: "Y", category: "fun" })).status).toBe(400);
    await makeResource({ category: "aptitude" });
    expect((await api().get("/api/admin/placement-resources?category=company").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/placement-resources?q=zoho").set(auth)).body.meta.total).toBe(1);
    expect((await api().put(`/api/admin/placement-resources/${id}`).set(auth).send({ isSample: false })).body.data.isSample).toBe(false);

    const s = await loginAs("student");
    await api().post("/api/placement/applications").set(s.auth).send({ resourceId: id });
    await api().post("/api/bookmarks/toggle").set(s.auth).send({ resourceType: "placement", resourceId: id });
    expect((await api().delete(`/api/admin/placement-resources/${id}`).set(auth)).status).toBe(200);
    expect(await PlacementApplication.countDocuments()).toBe(0);
    expect(await Bookmark.countDocuments()).toBe(0);
  });

  it("learning paths and topics", async () => {
    const p = await api().post("/api/admin/learning/paths").set(auth).send({ language: "Go", overview: "o", roadmap: ["basics"] });
    expect(p.status).toBe(201);
    expect(p.body.data).toMatchObject({ slug: "go", totalTopics: 0 });
    const pid = p.body.data._id;

    const t = await api().post("/api/admin/learning/topics").set(auth).send({ path: pid, title: "Goroutines", notes: "n", exercises: ["e"], order: 1 });
    expect(t.status).toBe(201);
    expect((await api().post("/api/admin/learning/topics").set(auth).send({ path: "bad", title: "x" })).status).toBe(400);
    expect((await api().get(`/api/admin/learning/topics?path=${pid}`).set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/learning/paths").set(auth)).body.data[0].totalTopics).toBe(1);

    expect((await api().delete(`/api/admin/learning/paths/${pid}`).set(auth)).status).toBe(400);

    const s = await loginAs("user");
    await api().put(`/api/learning/progress/${t.body.data._id}`).set(s.auth).send({ completed: true });
    await api().post("/api/bookmarks/toggle").set(s.auth).send({ resourceType: "learning", resourceId: t.body.data._id });
    expect((await api().delete(`/api/admin/learning/topics/${t.body.data._id}`).set(auth)).status).toBe(200);
    expect(await LearningProgress.countDocuments()).toBe(0);
    expect(await Bookmark.countDocuments()).toBe(0);
    expect((await api().delete(`/api/admin/learning/paths/${pid}`).set(auth)).status).toBe(200);
  });

  it("returns 403 for a student on content writes", async () => {
    const s = await loginAs("student");
    expect((await api().post("/api/admin/dsa/topics").set(s.auth).send({ topicName: "x" })).status).toBe(403);
    expect((await api().post("/api/admin/dsa/topics").send({ topicName: "x" })).status).toBe(401);
  });

  it("paginates content lists", async () => {
    for (let i = 0; i < 3; i++) await makeCategory();
    const res = await api().get("/api/admin/interview/categories?page=2&limit=2").set(auth);
    expect(res.body.meta).toEqual({ total: 3, page: 2, limit: 2 });
    expect(res.body.data).toHaveLength(1);
  });
});
