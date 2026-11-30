const { api, loginAs, makeTopic, makeDSAQuestion } = require("./helpers");
const DSAProgress = require("../src/models/DSAProgress");
const Activity = require("../src/models/Activity");
const Bookmark = require("../src/models/Bookmark");

describe("GET /api/dsa/topics", () => {
  it("returns topics sorted by order with totalQuestions and the student's solvedCount", async () => {
    const t2 = await makeTopic({ topicName: "Strings", slug: "strings", order: 2 });
    const t1 = await makeTopic({ topicName: "Arrays", slug: "arrays", order: 1 });
    const q1 = await makeDSAQuestion({ topic: t1._id });
    await makeDSAQuestion({ topic: t1._id });
    await makeDSAQuestion({ topic: t2._id });

    const { auth } = await loginAs("student");
    await api().put(`/api/dsa/progress/${q1._id}`).set(auth).send({ status: "Solved" });

    const res = await api().get("/api/dsa/topics").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((t) => t.slug)).toEqual(["arrays", "strings"]);
    expect(res.body.data[0]).toMatchObject({ topicName: "Arrays", totalQuestions: 2, solvedCount: 1, order: 1 });
    expect(res.body.data[1]).toMatchObject({ totalQuestions: 1, solvedCount: 0 });
  });

  it("is readable by admin with solvedCount 0", async () => {
    await makeDSAQuestion();
    const { auth } = await loginAs("admin");
    const res = await api().get("/api/dsa/topics").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data[0].solvedCount).toBe(0);
  });

  it("returns 401 without a token and 403 for the general user role", async () => {
    expect((await api().get("/api/dsa/topics")).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get("/api/dsa/topics").set(auth)).status).toBe(403);
  });
});

describe("GET /api/dsa/questions", () => {
  let topicA;
  let topicB;
  let qs;
  let ctx;

  beforeEach(async () => {
    topicA = await makeTopic();
    topicB = await makeTopic();
    qs = [
      await makeDSAQuestion({ topic: topicA._id, title: "Two Sum", difficulty: "Easy" }),
      await makeDSAQuestion({ topic: topicA._id, title: "Three Sum", difficulty: "Medium" }),
      await makeDSAQuestion({ topic: topicB._id, title: "Word Ladder", difficulty: "Hard" }),
    ];
    ctx = await loginAs("student");
  });

  it("returns a paginated list with populated topic and per-user status/bookmarked", async () => {
    const res = await api().get("/api/dsa/questions").set(ctx.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ total: 3, page: 1, limit: 20 });
    const first = res.body.data[0];
    expect(first.topic).toEqual({ _id: String(topicA._id), topicName: topicA.topicName, slug: topicA.slug });
    expect(first).toMatchObject({ title: "Two Sum", status: "Not Started", bookmarked: false, solution: "sol" });
  });

  it("filters by topic, difficulty and case-insensitive title search", async () => {
    let res = await api().get(`/api/dsa/questions?topic=${topicA._id}`).set(ctx.auth);
    expect(res.body.meta.total).toBe(2);
    res = await api().get("/api/dsa/questions?difficulty=Hard").set(ctx.auth);
    expect(res.body.data.map((q) => q.title)).toEqual(["Word Ladder"]);
    res = await api().get("/api/dsa/questions?q=sUm").set(ctx.auth);
    expect(res.body.data.map((q) => q.title).sort()).toEqual(["Three Sum", "Two Sum"]);
    res = await api().get("/api/dsa/questions?q=(").set(ctx.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(0);
  });

  it("filters by bookmarked and status", async () => {
    await api().post("/api/bookmarks/toggle").set(ctx.auth).send({ resourceType: "dsa", resourceId: String(qs[2]._id) });
    await api().put(`/api/dsa/progress/${qs[0]._id}`).set(ctx.auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${qs[1]._id}`).set(ctx.auth).send({ status: "Attempted" });

    let res = await api().get("/api/dsa/questions?bookmarked=true").set(ctx.auth);
    expect(res.body.data.map((q) => q.title)).toEqual(["Word Ladder"]);
    expect(res.body.data[0].bookmarked).toBe(true);

    res = await api().get("/api/dsa/questions?status=Solved").set(ctx.auth);
    expect(res.body.data.map((q) => [q.title, q.status])).toEqual([["Two Sum", "Solved"]]);
    res = await api().get("/api/dsa/questions?status=Attempted").set(ctx.auth);
    expect(res.body.data.map((q) => q.title)).toEqual(["Three Sum"]);
    res = await api().get("/api/dsa/questions?status=Not%20Started").set(ctx.auth);
    expect(res.body.data.map((q) => q.title)).toEqual(["Word Ladder"]);
  });

  it("paginates and caps limit at 100", async () => {
    let res = await api().get("/api/dsa/questions?page=2&limit=2").set(ctx.auth);
    expect(res.body.meta).toEqual({ total: 3, page: 2, limit: 2 });
    expect(res.body.data).toHaveLength(1);
    res = await api().get("/api/dsa/questions?limit=500").set(ctx.auth);
    expect(res.body.meta.limit).toBe(100);
  });

  it("returns 400 for invalid filters", async () => {
    expect((await api().get("/api/dsa/questions?difficulty=Insane").set(ctx.auth)).status).toBe(400);
    expect((await api().get("/api/dsa/questions?topic=nope").set(ctx.auth)).status).toBe(400);
    expect((await api().get("/api/dsa/questions?status=Done").set(ctx.auth)).status).toBe(400);
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/dsa/questions")).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get("/api/dsa/questions").set(auth)).status).toBe(403);
  });
});

describe("GET /api/dsa/questions/:id", () => {
  it("returns a single question", async () => {
    const q = await makeDSAQuestion({ title: "Single" });
    const { auth } = await loginAs("student");
    const res = await api().get(`/api/dsa/questions/${q._id}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: String(q._id), title: "Single", status: "Not Started", bookmarked: false });
    expect(res.body.data.topic.topicName).toBeDefined();
  });

  it("returns 404 for unknown or malformed ids", async () => {
    const { auth } = await loginAs("admin");
    expect((await api().get("/api/dsa/questions/64b000000000000000000000").set(auth)).status).toBe(404);
    expect((await api().get("/api/dsa/questions/abc").set(auth)).status).toBe(404);
  });

  it("returns 401 / 403", async () => {
    const q = await makeDSAQuestion();
    expect((await api().get(`/api/dsa/questions/${q._id}`)).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get(`/api/dsa/questions/${q._id}`).set(auth)).status).toBe(403);
  });
});

describe("PUT /api/dsa/progress/:questionId", () => {
  it("upserts one progress row per (user, question) and sets completedAt when solved", async () => {
    const q = await makeDSAQuestion();
    const { user, auth } = await loginAs("student");

    let res = await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Attempted" });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ questionId: String(q._id), status: "Attempted", completedAt: null });

    res = await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Solved" });
    expect(res.body.data.status).toBe("Solved");
    expect(new Date(res.body.data.completedAt).getTime()).toBeGreaterThan(0);

    await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Solved" });
    expect(await DSAProgress.countDocuments({ user: user._id, question: q._id })).toBe(1);

    res = await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Not Started" });
    expect(res.body.data.completedAt).toBeNull();
    expect(await DSAProgress.countDocuments({ user: user._id })).toBe(1);
  });

  it("logs dsa_solved when a question becomes solved (not on repeat saves)", async () => {
    const q = await makeDSAQuestion({ title: "Logged" });
    const { user, auth } = await loginAs("student");
    await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Attempted" });
    expect(await Activity.countDocuments({ user: user._id, activityType: "dsa_solved" })).toBe(0);
    await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Solved" });
    const acts = await Activity.find({ user: user._id, activityType: "dsa_solved" }).lean();
    expect(acts).toHaveLength(1);
    expect(acts[0].meta.title).toBe("Logged");
  });

  it("returns 400 for an invalid status and 404 for a missing question", async () => {
    const q = await makeDSAQuestion();
    const { auth } = await loginAs("student");
    const bad = await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Done" });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.status).toBeDefined();
    const missing = await api().put("/api/dsa/progress/64b000000000000000000000").set(auth).send({ status: "Solved" });
    expect(missing.status).toBe(404);
  });

  it("returns 401 without a token and 403 for admin", async () => {
    const q = await makeDSAQuestion();
    expect((await api().put(`/api/dsa/progress/${q._id}`).send({ status: "Solved" })).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().put(`/api/dsa/progress/${q._id}`).set(auth).send({ status: "Solved" })).status).toBe(403);
  });
});

describe("GET /api/dsa/progress/summary", () => {
  it("computes totals, byTopic and byDifficulty for the current student only", async () => {
    const t1 = await makeTopic({ topicName: "Arrays", slug: "arrays", order: 1 });
    const t2 = await makeTopic({ topicName: "Graphs", slug: "graphs", order: 2 });
    const e1 = await makeDSAQuestion({ topic: t1._id, difficulty: "Easy" });
    const m1 = await makeDSAQuestion({ topic: t1._id, difficulty: "Medium" });
    const h1 = await makeDSAQuestion({ topic: t2._id, difficulty: "Hard" });
    await makeDSAQuestion({ topic: t2._id, difficulty: "Easy" });

    const me = await loginAs("student");
    const other = await loginAs("student");
    await api().put(`/api/dsa/progress/${e1._id}`).set(me.auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${h1._id}`).set(me.auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${m1._id}`).set(me.auth).send({ status: "Attempted" });
    await api().put(`/api/dsa/progress/${m1._id}`).set(other.auth).send({ status: "Solved" });

    const res = await api().get("/api/dsa/progress/summary").set(me.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 4,
      solved: 2,
      attempted: 1,
      byTopic: [
        { topicId: String(t1._id), topicName: "Arrays", total: 2, solved: 1 },
        { topicId: String(t2._id), topicName: "Graphs", total: 2, solved: 1 },
      ],
      byDifficulty: { Easy: { total: 2, solved: 1 }, Medium: { total: 1, solved: 0 }, Hard: { total: 1, solved: 1 } },
    });
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/dsa/progress/summary")).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().get("/api/dsa/progress/summary").set(auth)).status).toBe(403);
  });
});

describe("bookmark flag on DSA questions", () => {
  it("reflects only the current user's bookmarks", async () => {
    const q = await makeDSAQuestion();
    const a = await loginAs("student");
    const b = await loginAs("student");
    await Bookmark.create({ user: a.user._id, resourceType: "dsa", resourceId: q._id });
    expect((await api().get(`/api/dsa/questions/${q._id}`).set(a.auth)).body.data.bookmarked).toBe(true);
    expect((await api().get(`/api/dsa/questions/${q._id}`).set(b.auth)).body.data.bookmarked).toBe(false);
  });
});
