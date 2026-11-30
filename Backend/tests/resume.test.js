const { api, loginAs, validResume } = require("./helpers");
const Activity = require("../src/models/Activity");
const { resumeCompletion } = require("../src/utils/resume");

describe("resumeCompletion()", () => {
  it("is 0 for an empty resume and 100 when all 8 checks pass", () => {
    expect(resumeCompletion({})).toBe(0);
    expect(resumeCompletion(validResume())).toBe(100);
  });

  it("counts each check as 1/8", () => {
    expect(resumeCompletion({ personalInfo: { fullName: "A", email: "a@b.co" } })).toBe(25);
    expect(resumeCompletion({ personalInfo: { fullName: "A", email: "a@b.co" }, skills: ["a", "b"] })).toBe(25);
    expect(resumeCompletion({ personalInfo: { fullName: "A", email: "a@b.co" }, skills: ["a", "b", "c"] })).toBe(38);
    expect(resumeCompletion({ certifications: [{ name: "x" }] })).toBe(13);
  });
});

describe("POST /api/resumes", () => {
  it("creates a resume with completion and logs resume_saved", async () => {
    const { user, auth } = await loginAs("student");
    const res = await api().post("/api/resumes").set(auth).send(validResume({ achievements: ["Hackathon"], languages: ["English"] }));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      user: String(user._id),
      title: "My Resume",
      template: "modern",
      completion: 100,
      achievements: ["Hackathon"],
      languages: ["English"],
      internships: [expect.objectContaining({ company: "Acme" })],
    });
    expect(res.body.data.personalInfo).toMatchObject({ fullName: "Asha Rao", email: "asha@test.dev", address: "" });
    expect(await Activity.countDocuments({ user: user._id, activityType: "resume_saved" })).toBe(1);
  });

  it("computes partial completion", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/resumes").set(auth).send({ personalInfo: { fullName: "A", email: "a@b.co" } });
    expect(res.status).toBe(201);
    expect(res.body.data.completion).toBe(25);
  });

  it("returns 400 when fullName/email are missing or invalid", async () => {
    const { auth } = await loginAs("student");
    let res = await api().post("/api/resumes").set(auth).send({ title: "x" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["personalInfo.email", "personalInfo.fullName"]);
    res = await api().post("/api/resumes").set(auth).send({ personalInfo: { fullName: "A", email: "not-an-email" } });
    expect(res.status).toBe(400);
    expect(res.body.errors["personalInfo.email"]).toBeDefined();
  });

  it("returns 400 for an invalid template", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/resumes").set(auth).send(validResume({ template: "fancy" }));
    expect(res.status).toBe(400);
    expect(res.body.errors.template).toBeDefined();
  });

  it("returns 401 without a token and 403 for user/admin", async () => {
    expect((await api().post("/api/resumes").send(validResume())).status).toBe(401);
    for (const role of ["user", "admin"]) {
      const { auth } = await loginAs(role);
      expect((await api().post("/api/resumes").set(auth).send(validResume())).status).toBe(403);
    }
  });
});

describe("GET/PUT/DELETE /api/resumes/:id", () => {
  it("lists only my resumes", async () => {
    const me = await loginAs("student");
    const other = await loginAs("student");
    await api().post("/api/resumes").set(me.auth).send(validResume({ title: "Mine" }));
    await api().post("/api/resumes").set(other.auth).send(validResume({ title: "Theirs" }));
    const res = await api().get("/api/resumes").set(me.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => r.title)).toEqual(["Mine"]);
  });

  it("gets, updates (replacing only the sections sent) and deletes my resume", async () => {
    const { user, auth } = await loginAs("student");
    const created = (await api().post("/api/resumes").set(auth).send(validResume())).body.data;

    const got = await api().get(`/api/resumes/${created._id}`).set(auth);
    expect(got.status).toBe(200);
    expect(got.body.data._id).toBe(created._id);

    const upd = await api().put(`/api/resumes/${created._id}`).set(auth).send({ skills: ["Go"], summary: "" });
    expect(upd.status).toBe(200);
    expect(upd.body.data.skills).toEqual(["Go"]);
    expect(upd.body.data.projects).toHaveLength(1); // untouched section kept
    expect(upd.body.data.completion).toBe(75); // lost summary + skills checks
    expect(await Activity.countDocuments({ user: user._id, activityType: "resume_saved" })).toBe(2);

    const del = await api().delete(`/api/resumes/${created._id}`).set(auth);
    expect(del.status).toBe(200);
    expect(del.body.data).toBeNull();
    expect((await api().get(`/api/resumes/${created._id}`).set(auth)).status).toBe(404);
  });

  it("PUT validates the merged result", async () => {
    const { auth } = await loginAs("student");
    const created = (await api().post("/api/resumes").set(auth).send(validResume())).body.data;
    const res = await api().put(`/api/resumes/${created._id}`).set(auth).send({ personalInfo: { fullName: "Only Name" } });
    expect(res.status).toBe(400);
    expect(res.body.errors["personalInfo.email"]).toBeDefined();
  });

  it("another student's resume is 404 for get/put/delete", async () => {
    const owner = await loginAs("student");
    const intruder = await loginAs("student");
    const created = (await api().post("/api/resumes").set(owner.auth).send(validResume())).body.data;
    expect((await api().get(`/api/resumes/${created._id}`).set(intruder.auth)).status).toBe(404);
    expect((await api().put(`/api/resumes/${created._id}`).set(intruder.auth).send(validResume())).status).toBe(404);
    expect((await api().delete(`/api/resumes/${created._id}`).set(intruder.auth)).status).toBe(404);
    expect((await api().get(`/api/resumes/${created._id}`).set(owner.auth)).status).toBe(200);
  });

  it("malformed id is 404", async () => {
    const { auth } = await loginAs("student");
    expect((await api().get("/api/resumes/not-an-id").set(auth)).status).toBe(404);
  });

  it("returns 401 / 403 on list", async () => {
    expect((await api().get("/api/resumes")).status).toBe(401);
    const { auth } = await loginAs("user");
    expect((await api().get("/api/resumes").set(auth)).status).toBe(403);
  });
});
