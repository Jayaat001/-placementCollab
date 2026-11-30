const { api, loginAs, makeCategory, makeInterviewQuestion } = require("./helpers");
const InterviewProgress = require("../src/models/InterviewProgress");
const Activity = require("../src/models/Activity");

describe("GET /api/interview/categories", () => {
  it("returns categories with totalQuestions and completedCount", async () => {
    const html = await makeCategory({ categoryName: "HTML", slug: "html", order: 1 });
    const css = await makeCategory({ categoryName: "CSS", slug: "css", order: 2 });
    const q = await makeInterviewQuestion({ category: html._id });
    await makeInterviewQuestion({ category: html._id });
    await makeInterviewQuestion({ category: css._id });

    const { auth } = await loginAs("student");
    await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: true });

    const res = await api().get("/api/interview/categories").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.categoryName)).toEqual(["HTML", "CSS"]);
    expect(res.body.data[0]).toMatchObject({ slug: "html", totalQuestions: 2, completedCount: 1 });
    expect(res.body.data[1]).toMatchObject({ totalQuestions: 1, completedCount: 0 });
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/interview/categories")).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get("/api/interview/categories").set(auth)).status).toBe(403);
  });
});

describe("GET /api/interview/questions", () => {
  let cat;
  let q1;
  let q2;
  let ctx;
  beforeEach(async () => {
    cat = await makeCategory();
    q1 = await makeInterviewQuestion({ category: cat._id, question: "What is a closure?", difficulty: "Medium" });
    q2 = await makeInterviewQuestion({ question: "What is the event loop?", difficulty: "Hard" });
    ctx = await loginAs("student");
  });

  it("returns paginated questions with category, completed and bookmarked", async () => {
    const res = await api().get("/api/interview/questions").set(ctx.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ total: 2, page: 1, limit: 20 });
    expect(res.body.data[0]).toMatchObject({
      question: "What is a closure?",
      answer: "An answer",
      difficulty: "Medium",
      completed: false,
      bookmarked: false,
      category: { _id: String(cat._id), categoryName: cat.categoryName, slug: cat.slug },
    });
  });

  it("filters by category, difficulty, q, completed and bookmarked", async () => {
    await api().put(`/api/interview/progress/${q1._id}`).set(ctx.auth).send({ completed: true });
    await api().post("/api/bookmarks/toggle").set(ctx.auth).send({ resourceType: "interview", resourceId: String(q2._id) });

    const titles = async (qs) => (await api().get(`/api/interview/questions?${qs}`).set(ctx.auth)).body.data.map((q) => q.question);
    expect(await titles(`category=${cat._id}`)).toEqual(["What is a closure?"]);
    expect(await titles("difficulty=Hard")).toEqual(["What is the event loop?"]);
    expect(await titles("q=EVENT")).toEqual(["What is the event loop?"]);
    expect(await titles("completed=true")).toEqual(["What is a closure?"]);
    expect(await titles("completed=false")).toEqual(["What is the event loop?"]);
    expect(await titles("bookmarked=true")).toEqual(["What is the event loop?"]);
  });

  it("returns 400 for invalid filters", async () => {
    expect((await api().get("/api/interview/questions?completed=maybe").set(ctx.auth)).status).toBe(400);
    expect((await api().get("/api/interview/questions?category=xyz").set(ctx.auth)).status).toBe(400);
    expect((await api().get("/api/interview/questions?difficulty=x").set(ctx.auth)).status).toBe(400);
  });

  it("allows admin, rejects user and anonymous", async () => {
    const admin = await loginAs("admin");
    expect((await api().get("/api/interview/questions").set(admin.auth)).status).toBe(200);
    const user = await loginAs("user");
    expect((await api().get("/api/interview/questions").set(user.auth)).status).toBe(403);
    expect((await api().get("/api/interview/questions")).status).toBe(401);
  });
});

describe("PUT /api/interview/progress/:questionId", () => {
  it("upserts a single row and logs interview_completed once", async () => {
    const q = await makeInterviewQuestion();
    const { user, auth } = await loginAs("student");
    let res = await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ questionId: String(q._id), completed: true });
    await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: true });
    res = await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: false });
    expect(res.body.data.completed).toBe(false);

    expect(await InterviewProgress.countDocuments({ user: user._id, question: q._id })).toBe(1);
    expect(await Activity.countDocuments({ user: user._id, activityType: "interview_completed" })).toBe(1);
  });

  it("returns 400 when completed is not a boolean, 404 for unknown question", async () => {
    const q = await makeInterviewQuestion();
    const { auth } = await loginAs("student");
    expect((await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: "yes" })).status).toBe(400);
    expect((await api().put("/api/interview/progress/64b000000000000000000000").set(auth).send({ completed: true })).status).toBe(404);
  });

  it("returns 401 / 403", async () => {
    const q = await makeInterviewQuestion();
    expect((await api().put(`/api/interview/progress/${q._id}`).send({ completed: true })).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().put(`/api/interview/progress/${q._id}`).set(auth).send({ completed: true })).status).toBe(403);
  });
});

describe("GET /api/interview/progress/summary", () => {
  it("computes totals and byCategory", async () => {
    const a = await makeCategory({ categoryName: "SQL", slug: "sql", order: 1 });
    const b = await makeCategory({ categoryName: "HR Interview", slug: "hr-interview", order: 2 });
    const q1 = await makeInterviewQuestion({ category: a._id });
    await makeInterviewQuestion({ category: a._id });
    const q3 = await makeInterviewQuestion({ category: b._id });
    const { auth } = await loginAs("student");
    await api().put(`/api/interview/progress/${q1._id}`).set(auth).send({ completed: true });
    await api().put(`/api/interview/progress/${q3._id}`).set(auth).send({ completed: true });
    await api().put(`/api/interview/progress/${q3._id}`).set(auth).send({ completed: false });

    const res = await api().get("/api/interview/progress/summary").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 3,
      completed: 1,
      byCategory: [
        { categoryId: String(a._id), categoryName: "SQL", total: 2, completed: 1 },
        { categoryId: String(b._id), categoryName: "HR Interview", total: 1, completed: 0 },
      ],
    });
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/interview/progress/summary")).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get("/api/interview/progress/summary").set(auth)).status).toBe(403);
  });
});

describe("GET /api/interview/mock", () => {
  it("returns a random sample of the requested size from a category", async () => {
    const cat = await makeCategory();
    for (let i = 0; i < 6; i++) await makeInterviewQuestion({ category: cat._id });
    await makeInterviewQuestion();
    const { auth } = await loginAs("student");

    let res = await api().get(`/api/interview/mock?category=${cat._id}&count=4`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    expect(new Set(res.body.data.map((q) => q._id)).size).toBe(4);
    for (const q of res.body.data) {
      expect(q.category._id).toBe(String(cat._id));
      expect(q).toHaveProperty("completed", false);
      expect(q).toHaveProperty("bookmarked", false);
    }

    res = await api().get("/api/interview/mock").set(auth);
    expect(res.body.data).toHaveLength(5);
  });

  it.each(["0", "21", "abc"])("returns 400 for count=%s", async (count) => {
    const { auth } = await loginAs("student");
    expect((await api().get(`/api/interview/mock?count=${count}`).set(auth)).status).toBe(400);
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/interview/mock")).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().get("/api/interview/mock").set(auth)).status).toBe(403);
  });
});
