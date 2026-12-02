const { api, loginAs, makeDSAQuestion } = require("./helpers");
const CodeDraft = require("../src/models/CodeDraft");
const DSAProgress = require("../src/models/DSAProgress");
const Activity = require("../src/models/Activity");

const url = (q, lang = "") => `/api/dsa/questions/${q._id}/code${lang ? `/${lang}` : ""}`;

describe("v3 DSA code drafts", () => {
  it("GET is [] at first, PUT upserts one draft per language, GET lists them", async () => {
    const q = await makeDSAQuestion();
    const { auth } = await loginAs("student");

    let res = await api().get(url(q)).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);

    res = await api().put(url(q)).set(auth).send({ language: "python", code: "print('hi')" });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ language: "python", code: "print('hi')", updatedAt: expect.any(String) });

    await api().put(url(q)).set(auth).send({ language: "javascript", code: "console.log(1)" });
    res = await api().put(url(q)).set(auth).send({ language: "python", code: "print('v2')" });
    expect(res.body.data.code).toBe("print('v2')");
    expect(await CodeDraft.countDocuments()).toBe(2);

    res = await api().get(url(q)).set(auth);
    expect(res.body.data.map((d) => [d.language, d.code])).toEqual([
      ["javascript", "console.log(1)"],
      ["python", "print('v2')"],
    ]);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(["code", "language", "updatedAt"]);
  });

  it("validates language and code (empty allowed, max 50,000 chars)", async () => {
    const q = await makeDSAQuestion();
    const { auth } = await loginAs("student");

    let res = await api().put(url(q)).set(auth).send({ language: "rust", code: "fn main() {}" });
    expect(res.status).toBe(400);
    expect(res.body.errors.language).toBeDefined();
    res = await api().put(url(q)).set(auth).send({ language: "cpp" });
    expect(res.status).toBe(400);
    expect(res.body.errors.code).toBeDefined();
    res = await api().put(url(q)).set(auth).send({ language: "java", code: "x".repeat(50001) });
    expect(res.status).toBe(400);
    expect(res.body.errors.code).toMatch(/50,000/);

    expect((await api().put(url(q)).set(auth).send({ language: "java", code: "x".repeat(50000) })).status).toBe(200);
    res = await api().put(url(q)).set(auth).send({ language: "cpp", code: "" });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ language: "cpp", code: "" });
  });

  it("returns 404 for unknown questions and 403 for non-students", async () => {
    const q = await makeDSAQuestion();
    const { auth } = await loginAs("student");
    const missing = { _id: "64b000000000000000000000" };
    expect((await api().get(url(missing)).set(auth)).status).toBe(404);
    expect((await api().put(url(missing)).set(auth).send({ language: "python", code: "x" })).status).toBe(404);
    expect((await api().delete(url(missing, "python")).set(auth)).status).toBe(404);
    expect((await api().get(url({ _id: "nope" })).set(auth)).status).toBe(404);

    for (const role of ["admin", "user"]) {
      const other = await loginAs(role);
      expect((await api().get(url(q)).set(other.auth)).status).toBe(403);
      expect((await api().put(url(q)).set(other.auth).send({ language: "python", code: "x" })).status).toBe(403);
    }
    expect((await api().get(url(q))).status).toBe(401);
  });

  it("DELETE resets one language and is idempotent; unknown language is 400", async () => {
    const q = await makeDSAQuestion();
    const { auth } = await loginAs("student");
    await api().put(url(q)).set(auth).send({ language: "python", code: "a" });
    await api().put(url(q)).set(auth).send({ language: "java", code: "b" });

    let res = await api().delete(url(q, "python")).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeNull();
    expect((await api().delete(url(q, "python")).set(auth)).status).toBe(200);
    expect((await api().get(url(q)).set(auth)).body.data.map((d) => d.language)).toEqual(["java"]);
    res = await api().delete(url(q, "ruby")).set(auth);
    expect(res.status).toBe(400);
    expect(res.body.errors.language).toBeDefined();
  });

  it("saving non-empty code turns Not Started into Attempted (no Activity), never downgrades Solved", async () => {
    const [q1, q2, q3] = [await makeDSAQuestion(), await makeDSAQuestion(), await makeDSAQuestion()];
    const { user, auth } = await loginAs("student");

    await api().put(url(q1)).set(auth).send({ language: "python", code: "   " }); // blank: still not started
    expect(await DSAProgress.countDocuments({ user: user._id })).toBe(0);

    await api().put(url(q1)).set(auth).send({ language: "python", code: "def solve(): pass" });
    expect((await DSAProgress.findOne({ user: user._id, question: q1._id }).lean()).status).toBe("Attempted");

    await api().put(`/api/dsa/progress/${q2._id}`).set(auth).send({ status: "Solved" });
    await api().put(url(q2)).set(auth).send({ language: "cpp", code: "int main() {}" });
    const solved = await DSAProgress.findOne({ user: user._id, question: q2._id }).lean();
    expect(solved.status).toBe("Solved");
    expect(solved.completedAt).toBeInstanceOf(Date);

    await api().put(`/api/dsa/progress/${q3._id}`).set(auth).send({ status: "Not Started" });
    await api().put(url(q3)).set(auth).send({ language: "java", code: "class A {}" });
    expect((await DSAProgress.findOne({ user: user._id, question: q3._id }).lean()).status).toBe("Attempted");

    expect(await Activity.countDocuments({ user: user._id, activityType: { $ne: "login" } })).toBe(1); // only the dsa_solved
    const detail = (await api().get(`/api/dsa/questions/${q1._id}`).set(auth)).body.data;
    expect(detail.status).toBe("Attempted");
  });

  it("hasCode is per student on the list and detail (non-empty drafts only)", async () => {
    const [q1, q2, q3] = [await makeDSAQuestion(), await makeDSAQuestion(), await makeDSAQuestion()];
    const a = await loginAs("student");
    const b = await loginAs("student");
    const admin = await loginAs("admin");
    await api().put(url(q1)).set(a.auth).send({ language: "python", code: "x = 1" });
    await api().put(url(q2)).set(a.auth).send({ language: "python", code: "" });
    await api().put(url(q3)).set(b.auth).send({ language: "java", code: "class B {}" });

    const listA = (await api().get("/api/dsa/questions").set(a.auth)).body.data;
    const has = (list) => Object.fromEntries(list.map((q) => [q._id, q.hasCode]));
    expect(has(listA)).toEqual({ [q1._id]: true, [q2._id]: false, [q3._id]: false });
    expect(has((await api().get("/api/dsa/questions").set(b.auth)).body.data)).toEqual({ [q1._id]: false, [q2._id]: false, [q3._id]: true });
    expect((await api().get("/api/dsa/questions").set(admin.auth)).body.data.every((q) => q.hasCode === false)).toBe(true);
    expect((await api().get(`/api/dsa/questions/${q1._id}`).set(a.auth)).body.data.hasCode).toBe(true);
    expect((await api().get(`/api/dsa/questions/${q1._id}`).set(b.auth)).body.data.hasCode).toBe(false);

    await api().delete(url(q1, "python")).set(a.auth);
    expect((await api().get(`/api/dsa/questions/${q1._id}`).set(a.auth)).body.data.hasCode).toBe(false);
  });

  it("drafts are isolated between students", async () => {
    const q = await makeDSAQuestion();
    const a = await loginAs("student");
    const b = await loginAs("student");
    await api().put(url(q)).set(a.auth).send({ language: "python", code: "mine" });
    expect((await api().get(url(q)).set(b.auth)).body.data).toEqual([]);
    await api().put(url(q)).set(b.auth).send({ language: "python", code: "theirs" });
    await api().delete(url(q, "python")).set(b.auth);
    expect((await api().get(url(q)).set(a.auth)).body.data[0].code).toBe("mine");
  });

  it("cascades on question delete and user delete", async () => {
    const [q1, q2] = [await makeDSAQuestion(), await makeDSAQuestion()];
    const a = await loginAs("student");
    const b = await loginAs("student");
    const admin = await loginAs("admin");
    for (const s of [a, b]) {
      await api().put(url(q1)).set(s.auth).send({ language: "python", code: "x" });
      await api().put(url(q2)).set(s.auth).send({ language: "python", code: "y" });
    }
    expect((await api().delete(`/api/admin/dsa/questions/${q1._id}`).set(admin.auth)).status).toBe(200);
    expect(await CodeDraft.countDocuments({ question: q1._id })).toBe(0);
    expect(await CodeDraft.countDocuments({ question: q2._id })).toBe(2);

    expect((await api().delete(`/api/admin/users/${a.user._id}`).set(admin.auth)).status).toBe(200);
    expect(await CodeDraft.countDocuments({ user: a.user._id })).toBe(0);
    expect(await CodeDraft.countDocuments({ user: b.user._id })).toBe(1);
  });

  it("has a unique {user, question, language} index", async () => {
    await CodeDraft.createIndexes();
    const idx = await CodeDraft.collection.indexes();
    expect(idx.some((i) => i.unique && JSON.stringify(i.key) === JSON.stringify({ user: 1, question: 1, language: 1 }))).toBe(true);
  });
});
