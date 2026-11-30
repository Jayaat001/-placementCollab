const { api, loginAs, makeTopic, makeDSAQuestion, makeCategory, makeInterviewQuestion, makePath, makeLearningTopic, makeResource } = require("./helpers");
const Bookmark = require("../src/models/Bookmark");

describe("POST /api/bookmarks/toggle", () => {
  it("toggles on, then off (idempotent pair)", async () => {
    const topic = await makeTopic({ topicName: "Arrays", slug: "arrays" });
    const q = await makeDSAQuestion({ topic: topic._id, title: "Two Sum" });
    const { user, auth } = await loginAs("student");

    let res = await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "dsa", resourceId: String(q._id) });
    expect(res.status).toBe(200);
    expect(res.body.data.bookmarked).toBe(true);
    expect(res.body.data.bookmark).toMatchObject({ resourceType: "dsa", resourceId: String(q._id), title: "Two Sum", subtitle: "Arrays" });
    expect(res.body.data.bookmark._id).toBeDefined();
    expect(res.body.data.bookmark.createdAt).toBeDefined();
    expect(await Bookmark.countDocuments({ user: user._id })).toBe(1);

    res = await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "dsa", resourceId: String(q._id) });
    expect(res.body.data).toEqual({ bookmarked: false, bookmark: null });
    expect(await Bookmark.countDocuments({ user: user._id })).toBe(0);
  });

  it("resolves title/subtitle for every resource type", async () => {
    const cat = await makeCategory({ categoryName: "React.js", slug: "react-js" });
    const iq = await makeInterviewQuestion({ category: cat._id, question: "What is JSX?" });
    const path = await makePath({ language: "Python", slug: "python" });
    const lt = await makeLearningTopic({ path: path._id, title: "Lists" });
    const pr = await makeResource({ companyName: "Infosys", role: "Systems Engineer" });
    const { auth } = await loginAs("user");

    const toggle = (resourceType, id) => api().post("/api/bookmarks/toggle").set(auth).send({ resourceType, resourceId: String(id) });
    expect((await toggle("interview", iq._id)).body.data.bookmark).toMatchObject({ title: "What is JSX?", subtitle: "React.js" });
    expect((await toggle("learning", lt._id)).body.data.bookmark).toMatchObject({ title: "Lists", subtitle: "Python" });
    expect((await toggle("placement", pr._id)).body.data.bookmark).toMatchObject({ title: "Infosys", subtitle: "Systems Engineer" });
  });

  it("returns 404 if the resource does not exist", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "dsa", resourceId: "64b000000000000000000000" });
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid type or id", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "video", resourceId: "x" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["resourceId", "resourceType"]);
  });

  it("returns 401 without a token and 403 for admin", async () => {
    const r = await makeResource();
    const body = { resourceType: "placement", resourceId: String(r._id) };
    expect((await api().post("/api/bookmarks/toggle").send(body)).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().post("/api/bookmarks/toggle").set(auth).send(body)).status).toBe(403);
  });
});

describe("GET /api/bookmarks", () => {
  it("lists the user's bookmarks newest first, filtered by type", async () => {
    const q = await makeDSAQuestion();
    const r = await makeResource();
    const { user, auth } = await loginAs("student");
    const other = await loginAs("student");
    await Bookmark.create({ user: user._id, resourceType: "dsa", resourceId: q._id, createdAt: new Date(Date.now() - 60000) });
    await Bookmark.create({ user: user._id, resourceType: "placement", resourceId: r._id });
    await Bookmark.create({ user: other.user._id, resourceType: "placement", resourceId: r._id });

    let res = await api().get("/api/bookmarks").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((b) => b.resourceType)).toEqual(["placement", "dsa"]);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(["_id", "createdAt", "resourceId", "resourceType", "subtitle", "title"]);

    res = await api().get("/api/bookmarks?type=dsa").set(auth);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].resourceId).toBe(String(q._id));
  });

  it("returns 400 for an invalid type", async () => {
    const { auth } = await loginAs("user");
    expect((await api().get("/api/bookmarks?type=nope").set(auth)).status).toBe(400);
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/bookmarks")).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().get("/api/bookmarks").set(auth)).status).toBe(403);
  });
});

describe("DELETE /api/bookmarks/:id", () => {
  it("deletes own bookmark; another user's bookmark is 404", async () => {
    const r = await makeResource();
    const owner = await loginAs("user");
    const intruder = await loginAs("student");
    const bm = await Bookmark.create({ user: owner.user._id, resourceType: "placement", resourceId: r._id });

    expect((await api().delete(`/api/bookmarks/${bm._id}`).set(intruder.auth)).status).toBe(404);
    const res = await api().delete(`/api/bookmarks/${bm._id}`).set(owner.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeNull();
    expect(await Bookmark.countDocuments()).toBe(0);
    expect((await api().delete(`/api/bookmarks/${bm._id}`).set(owner.auth)).status).toBe(404);
  });

  it("returns 401 / 403", async () => {
    expect((await api().delete("/api/bookmarks/64b000000000000000000000")).status).toBe(401);
    const { auth } = await loginAs("admin");
    expect((await api().delete("/api/bookmarks/64b000000000000000000000").set(auth)).status).toBe(403);
  });
});
