const { api, loginAs, makeJob } = require("./helpers");
const PlacementApplication = require("../src/models/PlacementApplication");

describe("GET /api/jobs", () => {
  it.each(["student", "user", "admin"])("is readable by %s; defaults to open jobs, soonest deadline first", async (role) => {
    await makeJob({ title: "Later", deadlineInDays: 20 });
    await makeJob({ title: "Sooner", deadlineInDays: 2 });
    await makeJob({ title: "Closed", deadlineInDays: -1 });
    const { auth } = await loginAs(role);

    const res = await api().get("/api/jobs").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((j) => j.title)).toEqual(["Sooner", "Later"]);
    expect(res.body.meta).toEqual({ total: 2, page: 1, limit: 20 });
    const j = res.body.data[0];
    expect(j).toMatchObject({ status: "open", isSample: true, applicantCount: 0, application: null, bookmarked: false, driveDate: null });
    expect(Object.keys(j)).toEqual(
      expect.arrayContaining(["_id", "company", "title", "type", "location", "workMode", "ctc", "ctcLpa", "openings", "eligibility", "skills", "description", "responsibilities", "rounds", "deadline", "createdAt", "updatedAt"])
    );
  });

  it("filters by status, type, workMode, location and q; sorts by ctc/newest; paginates", async () => {
    await makeJob({ company: "Alpha Corp", title: "Data Intern", type: "Internship", workMode: "Remote", location: "Remote", ctcLpa: 3, skills: ["Python"] });
    await makeJob({ company: "Beta Labs", title: "SDE", type: "Full-time", workMode: "Hybrid", location: "Pune", ctcLpa: 12 });
    await makeJob({ company: "Gamma Ltd", title: "QA", type: "Full-time", workMode: "On-site", location: "Pune", ctcLpa: 5, deadlineInDays: -3 });
    const { auth } = await loginAs("student");
    const titles = async (qs) => (await api().get(`/api/jobs?${qs}`).set(auth)).body.data.map((j) => j.title);

    expect(await titles("status=closed")).toEqual(["QA"]);
    expect((await titles("status=all")).sort()).toEqual(["Data Intern", "QA", "SDE"]);
    expect(await titles("type=Internship")).toEqual(["Data Intern"]);
    expect(await titles("workMode=Hybrid")).toEqual(["SDE"]);
    expect(await titles("location=pune&status=all&sort=ctc")).toEqual(["SDE", "QA"]);
    expect(await titles("q=python")).toEqual(["Data Intern"]); // matches skills
    expect(await titles("q=beta")).toEqual(["SDE"]); // matches company
    expect(await titles("sort=ctc")).toEqual(["SDE", "Data Intern"]);
    expect((await titles("sort=newest")).length).toBe(2);

    const page = await api().get("/api/jobs?limit=1&page=2").set(auth);
    expect(page.body.meta).toEqual({ total: 2, page: 2, limit: 1 });
    expect(page.body.data).toHaveLength(1);

    const closed = (await api().get("/api/jobs?status=closed").set(auth)).body.data[0];
    expect(closed.status).toBe("closed");
  });

  it("returns 400 for invalid filters and 401 without a token", async () => {
    const { auth } = await loginAs("student");
    for (const qs of ["status=soon", "sort=random", "type=Contract", "workMode=Moon"]) {
      const res = await api().get(`/api/jobs?${qs}`).set(auth);
      expect(res.status).toBe(400);
      expect(Object.keys(res.body.errors)).toHaveLength(1);
    }
    expect((await api().get("/api/jobs")).status).toBe(401);
  });

  it("decorates with the student's application, bookmarks and applicantCount", async () => {
    const job = await makeJob();
    const s1 = await loginAs("student");
    const s2 = await loginAs("student");
    const app = (await api().post("/api/placement/applications").set(s1.auth).send({ jobId: String(job._id), applicationStatus: "Applied" })).body.data;
    await api().post("/api/placement/applications").set(s2.auth).send({ jobId: String(job._id) });
    await api().post("/api/bookmarks/toggle").set(s1.auth).send({ resourceType: "job", resourceId: String(job._id) });

    const mine = (await api().get("/api/jobs").set(s1.auth)).body.data[0];
    expect(mine).toMatchObject({ applicantCount: 2, application: { _id: app._id, applicationStatus: "Applied" }, bookmarked: true });

    const user = await loginAs("user");
    await api().post("/api/bookmarks/toggle").set(user.auth).send({ resourceType: "job", resourceId: String(job._id) });
    expect((await api().get("/api/jobs").set(user.auth)).body.data[0]).toMatchObject({ applicantCount: 2, application: null, bookmarked: true });

    const admin = await loginAs("admin");
    expect((await api().get("/api/jobs").set(admin.auth)).body.data[0]).toMatchObject({ applicantCount: 2, application: null, bookmarked: false });
  });
});

describe("GET /api/jobs/filters", () => {
  it("returns distinct types, work modes and locations", async () => {
    await makeJob({ type: "Internship", workMode: "Remote", location: "Remote" });
    await makeJob({ type: "Full-time", workMode: "Hybrid", location: "Pune" });
    await makeJob({ type: "Full-time", workMode: "Hybrid", location: "Bengaluru", deadlineInDays: -2 });
    const { auth } = await loginAs("user");
    const res = await api().get("/api/jobs/filters").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ types: ["Full-time", "Internship"], workModes: ["Remote", "Hybrid"], locations: ["Bengaluru", "Pune", "Remote"] });
  });
});

describe("GET /api/jobs/:id", () => {
  it("returns the job with up to 3 similar open jobs of the same type", async () => {
    const job = await makeJob({ type: "Internship", title: "Main" });
    for (let i = 0; i < 4; i++) await makeJob({ type: "Internship", title: `Sim ${i}`, deadlineInDays: 5 + i });
    await makeJob({ type: "Internship", title: "Closed sim", deadlineInDays: -1 });
    await makeJob({ type: "Full-time", title: "Other type" });
    const { auth } = await loginAs("student");

    const res = await api().get(`/api/jobs/${job._id}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: String(job._id), title: "Main", status: "open", application: null });
    expect(res.body.data.similar.map((j) => j.title)).toEqual(["Sim 0", "Sim 1", "Sim 2"]);
    expect(res.body.data.similar[0]).toHaveProperty("applicantCount", 0);
  });

  it("returns 404 for unknown or malformed ids", async () => {
    const { auth } = await loginAs("student");
    expect((await api().get("/api/jobs/64b000000000000000000000").set(auth)).status).toBe(404);
    expect((await api().get("/api/jobs/not-an-id").set(auth)).status).toBe(404);
  });
});

describe("job bookmarks", () => {
  it("toggles a job bookmark with company/title as title/subtitle and filters by type", async () => {
    const job = await makeJob({ company: "Northwind Systems", title: "Graduate Engineer" });
    const { auth } = await loginAs("student");
    const res = await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "job", resourceId: String(job._id) });
    expect(res.status).toBe(200);
    expect(res.body.data.bookmark).toMatchObject({ resourceType: "job", title: "Northwind Systems", subtitle: "Graduate Engineer" });
    const list = await api().get("/api/bookmarks?type=job").set(auth);
    expect(list.body.data).toHaveLength(1);
    expect((await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "job", resourceId: "64b000000000000000000000" })).status).toBe(404);
  });
});

describe("Job model indexes", () => {
  it("allows one application per user and job", async () => {
    const job = await makeJob();
    const { user } = await loginAs("student");
    await PlacementApplication.create({ user: user._id, job: job._id });
    await expect(PlacementApplication.create({ user: user._id, job: job._id })).rejects.toMatchObject({ code: 11000 });
  });
});
