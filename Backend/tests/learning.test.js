const { api, loginAs, makePath, makeLearningTopic } = require("./helpers");
const LearningProgress = require("../src/models/LearningProgress");
const Activity = require("../src/models/Activity");

const setup = async () => {
  const js = await makePath({ language: "JavaScript", slug: "javascript", order: 1 });
  const sql = await makePath({ language: "SQL", slug: "sql", order: 2 });
  const t2 = await makeLearningTopic({ path: js._id, title: "Closures", order: 2 });
  const t1 = await makeLearningTopic({ path: js._id, title: "Variables", order: 1 });
  const t3 = await makeLearningTopic({ path: sql._id, title: "Joins", order: 1 });
  return { js, sql, t1, t2, t3 };
};

describe("GET /api/learning/paths", () => {
  it("lists paths without topics, with totalTopics and completedTopics", async () => {
    const { t1 } = await setup();
    const { auth } = await loginAs("student");
    await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: true });

    const res = await api().get("/api/learning/paths").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.slug)).toEqual(["javascript", "sql"]);
    expect(res.body.data[0]).toMatchObject({ language: "JavaScript", overview: "o", roadmap: ["a"], totalTopics: 2, completedTopics: 1 });
    expect(res.body.data[0].topics).toBeUndefined();
    expect(res.body.data[1]).toMatchObject({ totalTopics: 1, completedTopics: 0 });
  });

  it.each(["user", "admin"])("is readable by %s", async (role) => {
    await setup();
    const { auth } = await loginAs(role);
    expect((await api().get("/api/learning/paths").set(auth)).status).toBe(200);
  });

  it("returns 401 without a token", async () => {
    expect((await api().get("/api/learning/paths")).status).toBe(401);
  });
});

describe("GET /api/learning/paths/:slug", () => {
  it("returns the path with topics sorted by order and per-user completed", async () => {
    const { t2 } = await setup();
    const { auth } = await loginAs("user");
    await api().put(`/api/learning/progress/${t2._id}`).set(auth).send({ completed: true });

    const res = await api().get("/api/learning/paths/javascript").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ language: "JavaScript", totalTopics: 2, completedTopics: 1 });
    expect(res.body.data.topics.map((t) => [t.title, t.completed])).toEqual([
      ["Variables", false],
      ["Closures", true],
    ]);
    expect(res.body.data.topics[0]).toMatchObject({ notes: "n", exercises: ["e"], order: 1, path: String(res.body.data._id) });
  });

  it("returns 404 for an unknown slug", async () => {
    const { auth } = await loginAs("student");
    expect((await api().get("/api/learning/paths/cobol").set(auth)).status).toBe(404);
  });

  it("returns 401 without a token", async () => {
    expect((await api().get("/api/learning/paths/javascript")).status).toBe(401);
  });
});

describe("PUT /api/learning/progress/:topicId", () => {
  it("upserts one row and logs learning_completed once", async () => {
    const { t1 } = await setup();
    const { user, auth } = await loginAs("student");
    const res = await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ topicId: String(t1._id), completed: true });
    await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: true });
    const off = await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: false });
    expect(off.body.data.completed).toBe(false);

    expect(await LearningProgress.countDocuments({ user: user._id })).toBe(1);
    const acts = await Activity.find({ user: user._id, activityType: "learning_completed" }).lean();
    expect(acts).toHaveLength(1);
    expect(acts[0].meta).toMatchObject({ title: "Variables", language: "JavaScript" });
  });

  it("works for the general user role", async () => {
    const { t3 } = await setup();
    const { auth } = await loginAs("user");
    expect((await api().put(`/api/learning/progress/${t3._id}`).set(auth).send({ completed: true })).status).toBe(200);
  });

  it("returns 400 for a non-boolean and 404 for an unknown topic", async () => {
    const { t1 } = await setup();
    const { auth } = await loginAs("student");
    expect((await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: 1 })).status).toBe(400);
    expect((await api().put("/api/learning/progress/64b000000000000000000000").set(auth).send({ completed: true })).status).toBe(404);
  });

  it("returns 401 without a token and 403 for admin", async () => {
    const { t1 } = await setup();
    expect((await api().put(`/api/learning/progress/${t1._id}`).send({ completed: true })).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().put(`/api/learning/progress/${t1._id}`).set(auth).send({ completed: true })).status).toBe(403);
  });
});
