const { api, loginAs, makePracticeSet, practiceQuestions } = require("./helpers");
const Activity = require("../src/models/Activity");
const PracticeAttempt = require("../src/models/PracticeAttempt");
const { gradeAttempt } = require("../src/utils/practice");

const noAnswers = (body) => {
  const json = JSON.stringify(body);
  expect(json).not.toMatch(/answerIndex/);
  expect(json).not.toMatch(/explanation/);
  expect(json).not.toMatch(/Because \d/);
};

// questions in helpers have answerIndex = i % 4
const answersFor = (set, picks) => set.questions.map((q, i) => ({ questionId: q._id, selectedIndex: picks[i] }));

describe("gradeAttempt()", () => {
  it("counts correct answers; null, missing, out-of-range and later duplicates are wrong", () => {
    const set = { questions: practiceQuestions(5).map((q, i) => ({ ...q, _id: `q${i}` })) };
    const r = gradeAttempt(set, [
      { questionId: "q0", selectedIndex: 0 }, // correct
      { questionId: "q0", selectedIndex: 3 }, // duplicate ignored
      { questionId: "q1", selectedIndex: 0 }, // wrong (answer 1)
      { questionId: "q2", selectedIndex: null }, // unanswered
      { questionId: "q3", selectedIndex: 9 }, // out of range
      // q4 missing
    ]);
    expect(r).toMatchObject({ score: 1, total: 5, percent: 20 });
    expect(r.review.map((x) => x.correct)).toEqual([true, false, false, false, false]);
    expect(r.review.map((x) => x.selectedIndex)).toEqual([0, 0, null, null, null]);
  });
});

describe("GET /api/practice/sets", () => {
  it.each(["student", "admin"])("lists sets for %s sorted by category then order, without questions or answers", async (role) => {
    await makePracticeSet({ title: "Verbal 1", slug: "verbal-1", category: "verbal", order: 1 });
    await makePracticeSet({ title: "Apt 2", slug: "apt-2", category: "aptitude", order: 2 });
    await makePracticeSet({ title: "Apt 1", slug: "apt-1", category: "aptitude", order: 1 });
    const { auth } = await loginAs(role);
    const res = await api().get("/api/practice/sets").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((s) => s.slug)).toEqual(["apt-1", "apt-2", "verbal-1"]);
    expect(res.body.data[0]).toMatchObject({ title: "Apt 1", category: "aptitude", difficulty: "Easy", durationMinutes: 10, questionCount: 4, attempts: 0, bestPercent: null });
    expect(res.body.data[0].questions).toBeUndefined();
    noAnswers(res.body);

    expect((await api().get("/api/practice/sets?category=verbal").set(auth)).body.data.map((s) => s.slug)).toEqual(["verbal-1"]);
  });

  it("returns 400 for a bad category, 403 for general users, 401 without token", async () => {
    const s = await loginAs("student");
    expect((await api().get("/api/practice/sets?category=sports").set(s.auth)).status).toBe(400);
    const u = await loginAs("user");
    expect((await api().get("/api/practice/sets").set(u.auth)).status).toBe(403);
    expect((await api().get("/api/practice/sets")).status).toBe(401);
  });
});

describe("GET /api/practice/sets/:slug", () => {
  it("returns questions with options only — never answers or explanations", async () => {
    const set = await makePracticeSet({ slug: "quant-basics" });
    const { auth } = await loginAs("student");
    const res = await api().get("/api/practice/sets/quant-basics").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: String(set._id), slug: "quant-basics", questionCount: 4 });
    expect(res.body.data.questions).toHaveLength(4);
    for (const q of res.body.data.questions) expect(Object.keys(q).sort()).toEqual(["_id", "options", "question"]);
    noAnswers(res.body);

    const admin = await loginAs("admin");
    noAnswers((await api().get("/api/practice/sets/quant-basics").set(admin.auth)).body);
    expect((await api().get("/api/practice/sets/missing").set(auth)).status).toBe(404);
  });
});

describe("POST /api/practice/sets/:slug/attempts", () => {
  it("grades on the server, returns the review, and logs practice_completed", async () => {
    const set = await makePracticeSet({ title: "Percentages", slug: "pct" });
    const { user, auth } = await loginAs("student");
    // answers are 0,1,2,3 -> pick 0 (right), 1 (right), 0 (wrong), null (unanswered)
    const res = await api()
      .post("/api/practice/sets/pct/attempts")
      .set(auth)
      .send({ answers: answersFor(set, [0, 1, 0, null]), timeTakenSec: 95 });
    expect(res.status).toBe(201);
    const d = res.body.data;
    expect(d).toMatchObject({ score: 2, total: 4, percent: 50, timeTakenSec: 95, set: { _id: String(set._id), title: "Percentages", slug: "pct", category: "aptitude" } });
    expect(d.review).toHaveLength(4);
    expect(d.review[2]).toEqual({
      questionId: String(set.questions[2]._id),
      question: "Question 3?",
      options: ["A", "B", "C", "D"],
      selectedIndex: 0,
      answerIndex: 2,
      correct: false,
      explanation: "Because 3",
    });
    expect(d.review.map((r) => r.correct)).toEqual([true, true, false, false]);

    const acts = await Activity.find({ user: user._id, activityType: "practice_completed" }).lean();
    expect(acts).toHaveLength(1);
    expect(acts[0].meta).toMatchObject({ title: "Percentages", score: 2, total: 4 });
  });

  it("treats missing answers as wrong (empty body scores 0)", async () => {
    await makePracticeSet({ slug: "empty" });
    const { auth } = await loginAs("student");
    const res = await api().post("/api/practice/sets/empty/attempts").set(auth).send({});
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ score: 0, total: 4, percent: 0, timeTakenSec: 0 });
  });

  it("scores 100% when all answers are right", async () => {
    const set = await makePracticeSet({ slug: "full" });
    const { auth } = await loginAs("student");
    const res = await api().post("/api/practice/sets/full/attempts").set(auth).send({ answers: answersFor(set, [0, 1, 2, 3]), timeTakenSec: 30 });
    expect(res.body.data).toMatchObject({ score: 4, percent: 100 });
  });

  it("validates the body, 404s for an unknown set and 403s for admins", async () => {
    const set = await makePracticeSet({ slug: "v" });
    const { auth } = await loginAs("student");
    const bad1 = await api().post("/api/practice/sets/v/attempts").set(auth).send({ answers: "all" });
    expect(bad1.status).toBe(400);
    expect(bad1.body.errors.answers).toBeDefined();
    const bad2 = await api().post("/api/practice/sets/v/attempts").set(auth).send({ answers: [{ questionId: String(set.questions[0]._id), selectedIndex: "A" }] });
    expect(bad2.status).toBe(400);
    const bad3 = await api().post("/api/practice/sets/v/attempts").set(auth).send({ answers: [], timeTakenSec: -5 });
    expect(bad3.body.errors.timeTakenSec).toBeDefined();
    expect((await api().post("/api/practice/sets/nope/attempts").set(auth).send({ answers: [] })).status).toBe(404);
    const admin = await loginAs("admin");
    expect((await api().post("/api/practice/sets/v/attempts").set(admin.auth).send({ answers: [] })).status).toBe(403);
    expect(await PracticeAttempt.countDocuments()).toBe(0);
  });
});

describe("attempt history and summary", () => {
  it("lists own attempts newest first without review, filters by set and limits", async () => {
    const a = await makePracticeSet({ slug: "a" });
    const b = await makePracticeSet({ slug: "b", category: "verbal" });
    const { auth } = await loginAs("student");
    const other = await loginAs("student");
    await api().post("/api/practice/sets/a/attempts").set(auth).send({ answers: answersFor(a, [0, 0, 0, 0]) });
    await api().post("/api/practice/sets/b/attempts").set(auth).send({ answers: answersFor(b, [0, 1, 2, 3]) });
    await api().post("/api/practice/sets/a/attempts").set(other.auth).send({ answers: [] });

    const res = await api().get("/api/practice/attempts").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((x) => x.set.slug)).toEqual(["b", "a"]);
    expect(res.body.data[0].review).toBeUndefined();
    expect(Object.keys(res.body.data[0]).sort()).toEqual(["_id", "createdAt", "percent", "score", "set", "timeTakenSec", "total"]);
    expect((await api().get("/api/practice/attempts?set=a").set(auth)).body.data).toHaveLength(1);
    expect((await api().get("/api/practice/attempts?limit=1").set(auth)).body.data).toHaveLength(1);
    expect((await api().get("/api/practice/attempts?set=unknown").set(auth)).body.data).toEqual([]);

    // set list shows this student's attempts and best score
    const sets = (await api().get("/api/practice/sets").set(auth)).body.data;
    expect(sets.find((s) => s.slug === "a")).toMatchObject({ attempts: 1, bestPercent: 25 });
    expect(sets.find((s) => s.slug === "b")).toMatchObject({ attempts: 1, bestPercent: 100 });
  });

  it("GET /attempts/:id returns the review to the owner and 404 to anyone else", async () => {
    const set = await makePracticeSet({ slug: "own" });
    const owner = await loginAs("student");
    const intruder = await loginAs("student");
    const id = (await api().post("/api/practice/sets/own/attempts").set(owner.auth).send({ answers: answersFor(set, [0, 1, 2, 3]) })).body.data._id;

    const res = await api().get(`/api/practice/attempts/${id}`).set(owner.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.review).toHaveLength(4);
    expect((await api().get(`/api/practice/attempts/${id}`).set(intruder.auth)).status).toBe(404);
    expect((await api().get("/api/practice/attempts/garbage").set(owner.auth)).status).toBe(404);
  });

  it("summarises attempts overall and by category", async () => {
    const a1 = await makePracticeSet({ slug: "a1", category: "aptitude" });
    await makePracticeSet({ slug: "a2", category: "aptitude" });
    const t1 = await makePracticeSet({ slug: "t1", category: "technical" });
    const { auth } = await loginAs("student");

    let res = await api().get("/api/practice/summary").set(auth);
    expect(res.body.data).toEqual({
      totalSets: 3,
      setsAttempted: 0,
      attempts: 0,
      avgPercent: 0,
      bestPercent: 0,
      byCategory: [
        { category: "aptitude", sets: 2, attempts: 0, avgPercent: 0 },
        { category: "technical", sets: 1, attempts: 0, avgPercent: 0 },
      ],
    });

    await api().post("/api/practice/sets/a1/attempts").set(auth).send({ answers: answersFor(a1, [0, 1, 2, 3]) }); // 100
    await api().post("/api/practice/sets/a1/attempts").set(auth).send({ answers: answersFor(a1, [0, 1, 0, 0]) }); // 50
    await api().post("/api/practice/sets/t1/attempts").set(auth).send({ answers: answersFor(t1, [0, 0, 0, 0]) }); // 25

    res = await api().get("/api/practice/summary").set(auth);
    expect(res.body.data).toEqual({
      totalSets: 3,
      setsAttempted: 2,
      attempts: 3,
      avgPercent: 58, // (100 + 50 + 25) / 3 = 58.33
      bestPercent: 100,
      byCategory: [
        { category: "aptitude", sets: 2, attempts: 2, avgPercent: 75 },
        { category: "technical", sets: 1, attempts: 1, avgPercent: 25 },
      ],
    });

    const admin = await loginAs("admin");
    expect((await api().get("/api/practice/summary").set(admin.auth)).status).toBe(403);
  });
});
