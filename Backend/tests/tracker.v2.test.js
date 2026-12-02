const { api, loginAs, makeJob, makeResource } = require("./helpers");
const Activity = require("../src/models/Activity");
const PlacementApplication = require("../src/models/PlacementApplication");

describe("v2 tracker: job applications", () => {
  it("lets one student track several jobs (no collision on resource:null) alongside a legacy resource row", async () => {
    const [j1, j2, j3] = [await makeJob({ company: "Alpha" }), await makeJob({ company: "Beta" }), await makeJob({ company: "Gamma" })];
    const r = await makeResource({ companyName: "Legacy Co" });
    const { auth } = await loginAs("student");

    for (const j of [j1, j2, j3]) {
      const res = await api().post("/api/placement/applications").set(auth).send({ jobId: String(j._id) });
      expect(res.status).toBe(201);
    }
    const legacy = await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id), applicationStatus: "Applied" });
    expect(legacy.status).toBe(201);
    expect(legacy.body.data).toMatchObject({ job: null, resource: { companyName: "Legacy Co" }, applicationStatus: "Applied", timeline: [{ status: "Applied" }] });

    // A second student can apply to the same job
    const other = await loginAs("student");
    expect((await api().post("/api/placement/applications").set(other.auth).send({ jobId: String(j1._id) })).status).toBe(201);

    const list = await api().get("/api/placement/applications").set(auth);
    expect(list.body.data).toHaveLength(4);
    expect(list.body.data.filter((a) => a.job).map((a) => a.job.company).sort()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(await PlacementApplication.countDocuments()).toBe(5);
    // No explicit nulls are stored, so the partial indexes skip the missing ref
    expect(await PlacementApplication.countDocuments({ resource: null, job: null })).toBe(0);
  });

  it("creates with a populated job, derived status and a first timeline entry", async () => {
    const job = await makeJob({ company: "Northwind Systems", title: "Graduate Engineer" });
    const { auth } = await loginAs("student");
    const res = await api().post("/api/placement/applications").set(auth).send({ jobId: String(job._id), notes: "Referral" });
    expect(res.status).toBe(201);
    const d = res.body.data;
    expect(d).toMatchObject({ applicationStatus: "Saved", notes: "Referral", resource: null, job: { _id: String(job._id), company: "Northwind Systems", status: "open" } });
    expect(d.timeline).toHaveLength(1);
    expect(d.timeline[0]).toEqual({ status: "Saved", at: expect.any(String), by: "student" });
    expect(d.currentRound).toBeNull();
    expect(d.user).toBeUndefined();
  });

  it("returns 409 for a duplicate job, 404 for an unknown job and 400 for a closed drive", async () => {
    const job = await makeJob();
    const closed = await makeJob({ deadlineInDays: -1 });
    const { auth } = await loginAs("student");
    await api().post("/api/placement/applications").set(auth).send({ jobId: String(job._id) });
    expect((await api().post("/api/placement/applications").set(auth).send({ jobId: String(job._id) })).status).toBe(409);
    expect((await api().post("/api/placement/applications").set(auth).send({ jobId: "64b000000000000000000000" })).status).toBe(404);

    const res = await api().post("/api/placement/applications").set(auth).send({ jobId: String(closed._id) });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Applications for this drive are closed");
  });

  it("returns 400 when both or neither of jobId/resourceId are sent, or jobId is malformed", async () => {
    const job = await makeJob();
    const r = await makeResource();
    const { auth } = await loginAs("student");
    const both = await api().post("/api/placement/applications").set(auth).send({ jobId: String(job._id), resourceId: String(r._id) });
    expect(both.status).toBe(400);
    expect(both.body.errors.jobId).toBeDefined();
    const neither = await api().post("/api/placement/applications").set(auth).send({ notes: "x" });
    expect(neither.status).toBe(400);
    expect(neither.body.errors).toHaveProperty("jobId");
    const bad = await api().post("/api/placement/applications").set(auth).send({ jobId: "nope" });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.jobId).toBeDefined();
  });

  it("PATCH appends to the timeline only when the status changes and logs job details", async () => {
    const job = await makeJob({ company: "Bluepeak Analytics", title: "Data Analyst Intern" });
    const { user, auth } = await loginAs("student");
    const app = (await api().post("/api/placement/applications").set(auth).send({ jobId: String(job._id) })).body.data;

    let res = await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ applicationStatus: "Applied" });
    expect(res.status).toBe(200);
    expect(res.body.data.timeline.map((t) => t.status)).toEqual(["Saved", "Applied"]);
    res = await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ notes: "Waiting" });
    expect(res.body.data.timeline).toHaveLength(2);
    // v3: "Interview" is a recruiter status, so a student PATCH to it is rejected
    res = await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ applicationStatus: "Interview" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("This status is updated by the recruiter");
    res = await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ applicationStatus: "Withdrawn" });
    expect(res.body.data).toMatchObject({ applicationStatus: "Withdrawn", notes: "Waiting", job: { company: "Bluepeak Analytics" } });
    expect(res.body.data.timeline.map((t) => t.status)).toEqual(["Saved", "Applied", "Withdrawn"]);

    const acts = await Activity.find({ user: user._id, activityType: "placement_updated" }).sort({ timestamp: 1 }).lean();
    expect(acts.at(-1).meta).toMatchObject({ companyName: "Bluepeak Analytics", role: "Data Analyst Intern", from: "Applied", to: "Withdrawn" });
  });

  it("legacy rows without a timeline still list and update", async () => {
    const r = await makeResource({ companyName: "Old Co" });
    const { user, auth } = await loginAs("student");
    const raw = await PlacementApplication.collection.insertOne({ user: user._id, resource: r._id, applicationStatus: "Applied", notes: "", createdAt: new Date(), updatedAt: new Date() });
    let list = await api().get("/api/placement/applications").set(auth);
    expect(list.body.data[0]).toMatchObject({ job: null, resource: { companyName: "Old Co" }, timeline: [] });
    const res = await api().patch(`/api/placement/applications/${raw.insertedId}`).set(auth).send({ applicationStatus: "Selected" });
    expect(res.status).toBe(200);
    expect(res.body.data.timeline.map((t) => t.status)).toEqual(["Selected"]);
  });

  it("the model rejects rows with both or neither ref", async () => {
    const job = await makeJob();
    const r = await makeResource();
    const { user } = await loginAs("student");
    await expect(PlacementApplication.create({ user: user._id })).rejects.toThrow(/exactly one/);
    await expect(PlacementApplication.create({ user: user._id, job: job._id, resource: r._id })).rejects.toThrow(/exactly one/);
  });

  it("uses partial unique indexes", async () => {
    await PlacementApplication.createIndexes();
    const idx = await PlacementApplication.collection.indexes();
    const byName = Object.fromEntries(idx.map((i) => [i.name, i]));
    expect(byName.user_resource_unique).toMatchObject({ unique: true, partialFilterExpression: { resource: { $type: "objectId" } } });
    expect(byName.user_job_unique).toMatchObject({ unique: true, partialFilterExpression: { job: { $type: "objectId" } } });
    expect(idx.some((i) => i.key.user === 1 && i.key.resource === 1 && !i.partialFilterExpression)).toBe(false);
  });
});
