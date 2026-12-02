const { api, loginAs, makeJob, makeResource } = require("./helpers");
const Activity = require("../src/models/Activity");
const PlacementApplication = require("../src/models/PlacementApplication");

const ROUNDS = ["Online assessment", "Technical interview", "HR interview"];

const post = (auth, body) => api().post("/api/placement/applications").set(auth).send(body);
const patch = (auth, id, body) => api().patch(`/api/placement/applications/${id}`).set(auth).send(body);
const adminPatch = (auth, id, body) => api().patch(`/api/admin/applications/${id}`).set(auth).send(body);

describe("v3 student: create (POST /applications)", () => {
  it("action save (default) and apply; the legacy applicationStatus alias still works", async () => {
    const [j1, j2, j3, j4] = [await makeJob(), await makeJob(), await makeJob(), await makeJob()];
    const { auth } = await loginAs("student");

    let res = await post(auth, { jobId: String(j1._id) });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ applicationStatus: "Saved", currentRound: null, timeline: [{ status: "Saved", by: "student" }] });

    res = await post(auth, { jobId: String(j2._id), action: "apply" });
    expect(res.status).toBe(201);
    expect(res.body.data.applicationStatus).toBe("Applied");
    expect(res.body.data.timeline).toEqual([{ status: "Applied", at: expect.any(String), by: "student" }]);

    expect((await post(auth, { jobId: String(j3._id), applicationStatus: "Applied" })).body.data.applicationStatus).toBe("Applied");
    expect((await post(auth, { jobId: String(j4._id), applicationStatus: "Saved" })).body.data.applicationStatus).toBe("Saved");
  });

  it("returns 400 for recruiter statuses, unknown actions and closed jobs (save or apply)", async () => {
    const job = await makeJob();
    const closed = await makeJob({ deadlineInDays: -1 });
    const { auth } = await loginAs("student");

    let res = await post(auth, { jobId: String(job._id), applicationStatus: "Interview" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("This status is updated by the recruiter");
    expect(res.body.errors.applicationStatus).toBeDefined();

    res = await post(auth, { jobId: String(job._id), action: "withdraw" });
    expect(res.status).toBe(400);
    expect(res.body.errors.action).toBeDefined();

    for (const action of ["save", "apply"]) {
      res = await post(auth, { jobId: String(closed._id), action });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Applications for this drive are closed");
    }
    expect(await PlacementApplication.countDocuments()).toBe(0);
  });
});

describe("v3 student: actions (PATCH /applications/:id)", () => {
  it("apply from Saved, withdraw, then everything is final; notes-only PATCH always works", async () => {
    const job = await makeJob({ company: "Bluepeak Analytics" });
    const { user, auth } = await loginAs("student");
    const app = (await post(auth, { jobId: String(job._id) })).body.data;

    let res = await patch(auth, app._id, { action: "withdraw" });
    expect(res.status).toBe(400); // can't withdraw a Saved job

    res = await patch(auth, app._id, { action: "apply" });
    expect(res.status).toBe(200);
    expect(res.body.data.applicationStatus).toBe("Applied");

    res = await patch(auth, app._id, { action: "apply" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("You have already applied to this drive");

    // Sending the current status again is a no-op (v2 behaviour)
    res = await patch(auth, app._id, { applicationStatus: "Applied" });
    expect(res.status).toBe(200);
    expect(res.body.data.timeline).toHaveLength(2);

    for (const status of ["Shortlisted", "Interview", "Selected", "Rejected"]) {
      res = await patch(auth, app._id, { applicationStatus: status });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe("This status is updated by the recruiter");
    }
    res = await patch(auth, app._id, { applicationStatus: "Saved" });
    expect(res.status).toBe(400);

    res = await patch(auth, app._id, { action: "withdraw", notes: "Got another offer" });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ applicationStatus: "Withdrawn", notes: "Got another offer" });
    expect(res.body.data.timeline.map((t) => [t.status, t.by])).toEqual([
      ["Saved", "student"],
      ["Applied", "student"],
      ["Withdrawn", "student"],
    ]);

    for (const body of [{ action: "apply" }, { applicationStatus: "Applied" }]) {
      res = await patch(auth, app._id, body);
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/withdrawn and can no longer be changed/);
    }
    res = await patch(auth, app._id, { notes: "Final note" });
    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe("Final note");

    const acts = await Activity.find({ user: user._id, activityType: "placement_updated" }).lean();
    expect(acts.some((a) => a.meta.to === "Withdrawn" && a.meta.companyName === "Bluepeak Analytics")).toBe(true);
  });

  it("can't apply from Saved once the drive has closed, but can still withdraw an application", async () => {
    const job = await makeJob();
    const job2 = await makeJob();
    const { auth } = await loginAs("student");
    const saved = (await post(auth, { jobId: String(job._id) })).body.data;
    const applied = (await post(auth, { jobId: String(job2._id), action: "apply" })).body.data;
    await job.updateOne({ deadline: new Date(Date.now() - 60000) });
    await job2.updateOne({ deadline: new Date(Date.now() - 60000) });

    const res = await patch(auth, saved._id, { action: "apply" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Applications for this drive are closed");
    expect((await patch(auth, applied._id, { action: "withdraw" })).body.data.applicationStatus).toBe("Withdrawn");
  });

  it("validates action/notes with an errors map", async () => {
    const job = await makeJob();
    const { auth } = await loginAs("student");
    const app = (await post(auth, { jobId: String(job._id) })).body.data;
    const res = await patch(auth, app._id, { action: "save", notes: 5 });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["action", "notes"]);
  });

  it("legacy resource rows keep v2 free-form editing and deletion", async () => {
    const r = await makeResource();
    const { auth } = await loginAs("student");
    const app = (await post(auth, { resourceId: String(r._id), applicationStatus: "Interview" })).body.data;
    expect(app.applicationStatus).toBe("Interview");
    let res = await patch(auth, app._id, { applicationStatus: "Selected" });
    expect(res.status).toBe(200);
    res = await patch(auth, app._id, { applicationStatus: "Saved" });
    expect(res.body.data.applicationStatus).toBe("Saved");
    res = await patch(auth, app._id, { applicationStatus: "Applied" });
    expect(res.body.data.timeline.map((t) => t.status)).toEqual(["Interview", "Selected", "Saved", "Applied"]);
    expect((await api().delete(`/api/placement/applications/${app._id}`).set(auth)).status).toBe(200);
  });
});

describe("v3 student: remove (DELETE /applications/:id)", () => {
  it("only while Saved or Withdrawn", async () => {
    const [j1, j2] = [await makeJob(), await makeJob()];
    const { auth } = await loginAs("student");
    const saved = (await post(auth, { jobId: String(j1._id) })).body.data;
    const applied = (await post(auth, { jobId: String(j2._id), action: "apply" })).body.data;

    let res = await api().delete(`/api/placement/applications/${applied._id}`).set(auth);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Withdraw the application before removing it");

    expect((await api().delete(`/api/placement/applications/${saved._id}`).set(auth)).status).toBe(200);
    await patch(auth, applied._id, { action: "withdraw" });
    expect((await api().delete(`/api/placement/applications/${applied._id}`).set(auth)).status).toBe(200);
    expect(await PlacementApplication.countDocuments()).toBe(0);
  });

  it("is also refused for recruiter-driven statuses", async () => {
    const job = await makeJob({ rounds: ROUNDS });
    const { auth } = await loginAs("student");
    const admin = await loginAs("admin");
    const app = (await post(auth, { jobId: String(job._id), action: "apply" })).body.data;
    await adminPatch(admin.auth, app._id, { applicationStatus: "Rejected" });
    expect((await api().delete(`/api/placement/applications/${app._id}`).set(auth)).status).toBe(400);
  });
});

describe("v3 admin applications", () => {
  // Three students on two jobs, one row per pipeline position
  const setup = async () => {
    const admin = await loginAs("admin");
    const jobA = await makeJob({ company: "Northwind Systems", title: "Graduate Engineer", rounds: ROUNDS });
    const jobB = await makeJob({ company: "Lanternstone Fintech", title: "Backend Intern", rounds: ["Coding test"] });
    const asha = await loginAs("student", { name: "Asha Rao" });
    const ravi = await loginAs("student", { name: "Ravi Kumar" });
    const meera = await loginAs("student", { name: "Meera Nair" });
    const a1 = (await post(asha.auth, { jobId: String(jobA._id), action: "apply" })).body.data;
    const a2 = (await post(ravi.auth, { jobId: String(jobA._id) })).body.data; // Saved (private)
    const a3 = (await post(meera.auth, { jobId: String(jobB._id), action: "apply" })).body.data;
    const a4 = (await post(asha.auth, { jobId: String(jobB._id), action: "apply" })).body.data;
    return { admin, jobA, jobB, asha, ravi, meera, a1, a2, a3, a4 };
  };

  it("lists AdminApplications (newest update first), excludes Saved, and filters by job/status/q", async () => {
    const { admin, jobA, jobB, a1, a3, a4 } = await setup();
    await adminPatch(admin.auth, a3._id, { applicationStatus: "Shortlisted" });

    let res = await api().get("/api/admin/applications").set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ total: 3, page: 1, limit: 20 });
    expect(res.body.data.map((a) => a._id)[0]).toBe(a3._id); // most recently updated
    expect(res.body.data.some((a) => a.applicationStatus === "Saved")).toBe(false);
    const row = res.body.data.find((a) => a._id === a1._id);
    expect(row).toEqual({
      _id: a1._id,
      user: { _id: expect.any(String), name: "Asha Rao", email: expect.any(String) },
      job: { _id: String(jobA._id), company: "Northwind Systems", title: "Graduate Engineer", rounds: ROUNDS, deadline: expect.any(String), status: "open" },
      applicationStatus: "Applied",
      currentRound: null,
      timeline: [{ status: "Applied", at: expect.any(String), by: "student" }],
      appliedAt: row.timeline[0].at,
      updatedAt: expect.any(String),
    });

    expect((await api().get(`/api/admin/applications?job=${jobA._id}`).set(admin.auth)).body.data.map((a) => a._id)).toEqual([a1._id]);
    expect((await api().get(`/api/admin/applications?job=${jobB._id}`).set(admin.auth)).body.meta.total).toBe(2);
    expect((await api().get("/api/admin/applications?status=Shortlisted").set(admin.auth)).body.data.map((a) => a._id)).toEqual([a3._id]);
    expect((await api().get("/api/admin/applications?q=asha").set(admin.auth)).body.data.map((a) => a._id).sort()).toEqual([a1._id, a4._id].sort());
    expect((await api().get("/api/admin/applications?q=lanternstone").set(admin.auth)).body.meta.total).toBe(2);
    expect((await api().get("/api/admin/applications?q=backend%20intern").set(admin.auth)).body.meta.total).toBe(2);
    expect((await api().get("/api/admin/applications?q=ravi").set(admin.auth)).body.meta.total).toBe(0); // only Saved
    expect((await api().get("/api/admin/applications?limit=1&page=2").set(admin.auth)).body).toMatchObject({ meta: { total: 3, page: 2, limit: 1 } });

    expect((await api().get("/api/admin/applications?status=Saved").set(admin.auth)).status).toBe(400);
    expect((await api().get("/api/admin/applications?status=Hired").set(admin.auth)).status).toBe(400);
    expect((await api().get("/api/admin/applications?job=nope").set(admin.auth)).status).toBe(400);
  });

  it("does not list legacy resource rows", async () => {
    const admin = await loginAs("admin");
    const s = await loginAs("student");
    await post(s.auth, { resourceId: String((await makeResource())._id), applicationStatus: "Applied" });
    expect((await api().get("/api/admin/applications").set(admin.auth)).body.meta.total).toBe(0);
  });

  it("walks the pipeline with rounds and messages, logging application_updated for the student", async () => {
    const { admin, asha, a1 } = await setup();

    let res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Shortlisted", message: "  Shortlisted for the online assessment on 8 Dec (sample)  " });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ applicationStatus: "Shortlisted", currentRound: null });
    expect(res.body.data.timeline.at(-1)).toEqual({ status: "Shortlisted", at: expect.any(String), by: "recruiter", message: "Shortlisted for the online assessment on 8 Dec (sample)" });

    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview" });
    expect(res.status).toBe(400);
    expect(res.body.errors.round).toBe("Round is required for Interview");
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview", round: 3 });
    expect(res.status).toBe(400);
    expect(res.body.errors.round).toBe("Round must be between 0 and 2");

    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview", round: 0 });
    expect(res.body.data).toMatchObject({ applicationStatus: "Interview", currentRound: 0 });
    expect(res.body.data.timeline.at(-1)).toMatchObject({ by: "recruiter", round: 0, roundName: "Online assessment" });

    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview", round: 1, message: "Technical interview on Friday" });
    expect(res.body.data).toMatchObject({ applicationStatus: "Interview", currentRound: 1 });

    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Rejected" });
    expect(res.body.data).toMatchObject({ applicationStatus: "Rejected", currentRound: 1 }); // round where they stopped
    expect(res.body.data.timeline.at(-1)).toMatchObject({ status: "Rejected", round: 1, roundName: "Technical interview" });

    // Correction: back to Interview (one step), then forward to Selected
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview", round: 1 });
    expect(res.status).toBe(200);
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Selected" });
    expect(res.body.data).toMatchObject({ applicationStatus: "Selected", currentRound: 1 });
    expect(res.body.data.appliedAt).toBe(res.body.data.timeline[0].at);

    const acts = await Activity.find({ activityType: "application_updated" }).sort({ timestamp: 1, _id: 1 }).lean();
    expect(acts).toHaveLength(6); // failed (400) attempts log nothing
    expect(acts.every((a) => String(a.user) === String(asha.user._id))).toBe(true); // logged for the STUDENT
    expect(acts.at(-1).meta).toMatchObject({ company: "Northwind Systems", title: "Graduate Engineer", status: "Selected", roundName: "Technical interview" });
    expect(acts[0].meta).toMatchObject({ status: "Shortlisted", roundName: null });
    expect(await Activity.countDocuments({ user: admin.user._id, activityType: "application_updated" })).toBe(0);

    // The student sees it, and can no longer change a final status
    const mine = (await api().get("/api/placement/applications").set(asha.auth)).body.data.find((a) => a._id === a1._id);
    expect(mine).toMatchObject({ applicationStatus: "Selected", currentRound: 1 });
    expect((await patch(asha.auth, a1._id, { action: "withdraw" })).status).toBe(400);
  });

  it("refuses invalid recruiter moves and bad bodies with 400, unknown ids with 404", async () => {
    const { admin, a1, a2 } = await setup();
    let res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Selected" });
    expect(res.status).toBe(400);
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Interview", round: 0 });
    expect(res.status).toBe(400); // must be shortlisted first
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Withdrawn" });
    expect(res.status).toBe(400);
    res = await adminPatch(admin.auth, a2._id, { applicationStatus: "Shortlisted" }); // Saved row
    expect(res.status).toBe(400);
    res = await adminPatch(admin.auth, a1._id, { applicationStatus: "Hired", round: "x", message: "m".repeat(501) });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["applicationStatus", "message", "round"]);
    res = await adminPatch(admin.auth, a1._id, {});
    expect(res.status).toBe(400);
    expect((await adminPatch(admin.auth, "64b000000000000000000000", { applicationStatus: "Shortlisted" })).status).toBe(404);
    expect((await adminPatch(admin.auth, "nope", { applicationStatus: "Shortlisted" })).status).toBe(404);
    expect((await adminPatch(admin.auth, a1._id, { applicationStatus: "Shortlisted", message: "m".repeat(500) })).status).toBe(200);

    const s = await loginAs("student");
    const legacy = (await post(s.auth, { resourceId: String((await makeResource())._id), applicationStatus: "Applied" })).body.data;
    expect((await adminPatch(admin.auth, legacy._id, { applicationStatus: "Shortlisted" })).status).toBe(404);
    expect(await Activity.countDocuments({ activityType: "application_updated" })).toBe(1);
  });

  it("is admin only", async () => {
    const s = await loginAs("student");
    expect((await api().get("/api/admin/applications").set(s.auth)).status).toBe(403);
    expect((await adminPatch(s.auth, "64b000000000000000000000", { applicationStatus: "Shortlisted" })).status).toBe(403);
    expect((await api().get("/api/admin/applications")).status).toBe(401);
  });

  it("job applicants use the AdminApplication shape and exclude Saved", async () => {
    const { admin, jobA, a1 } = await setup();
    const res = await api().get(`/api/admin/jobs/${jobA._id}/applicants`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a._id)).toEqual([a1._id]);
    expect(res.body.data[0]).toMatchObject({ user: { name: "Asha Rao" }, job: { company: "Northwind Systems", rounds: ROUNDS }, currentRound: null, appliedAt: expect.any(String) });
  });

  it("application_updated counts as Placement in analytics", async () => {
    const { admin, a1 } = await setup();
    await adminPatch(admin.auth, a1._id, { applicationStatus: "Shortlisted" });
    const d = (await api().get("/api/admin/analytics").set(admin.auth)).body.data;
    expect(d.moduleEngagement.map((m) => m.module)).toEqual(["DSA", "Interview", "Resume", "Learning", "Placement", "Practice"]);
    expect(d.moduleEngagement.find((m) => m.module === "Placement").count).toBe(1);
    expect(d.dailyActivity.at(-1).count).toBe(1);
  });
});

describe("v3 student updates feed (GET /placement/updates)", () => {
  it("lists only recruiter-made entries across the student's applications, newest first, with a limit", async () => {
    const admin = await loginAs("admin");
    const jobA = await makeJob({ company: "Northwind Systems", title: "Graduate Engineer", rounds: ROUNDS });
    const jobB = await makeJob({ company: "Lanternstone Fintech", title: "Backend Intern", rounds: ROUNDS });
    const s = await loginAs("student");
    const other = await loginAs("student");
    const a = (await post(s.auth, { jobId: String(jobA._id), action: "apply" })).body.data;
    const b = (await post(s.auth, { jobId: String(jobB._id), action: "apply" })).body.data;
    const o = (await post(other.auth, { jobId: String(jobA._id), action: "apply" })).body.data;

    expect((await api().get("/api/placement/updates").set(s.auth)).body.data).toEqual([]);

    await adminPatch(admin.auth, a._id, { applicationStatus: "Shortlisted", message: "OA on 8 Dec (sample)" });
    await adminPatch(admin.auth, b._id, { applicationStatus: "Rejected" });
    await adminPatch(admin.auth, a._id, { applicationStatus: "Interview", round: 1 });
    await adminPatch(admin.auth, o._id, { applicationStatus: "Shortlisted" });

    const res = await api().get("/api/placement/updates").set(s.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0]).toEqual({
      applicationId: a._id,
      job: { _id: String(jobA._id), company: "Northwind Systems", title: "Graduate Engineer" },
      status: "Interview",
      at: expect.any(String),
      round: 1,
      roundName: "Technical interview",
      message: null,
    });
    expect(res.body.data.map((u) => u.status)).toEqual(["Interview", "Rejected", "Shortlisted"]);
    expect(res.body.data[2]).toMatchObject({ round: null, roundName: null, message: "OA on 8 Dec (sample)" });

    expect((await api().get("/api/placement/updates?limit=1").set(s.auth)).body.data).toHaveLength(1);
    expect((await api().get("/api/placement/updates?limit=abc").set(s.auth)).body.data).toHaveLength(3);
    expect((await api().get("/api/placement/updates").set(other.auth)).body.data).toHaveLength(1);
    expect((await api().get("/api/placement/updates").set(admin.auth)).status).toBe(403);
  });

  it("treats migrated entries without `by` by the migration rule", async () => {
    const job = await makeJob({ rounds: ROUNDS });
    const { user, auth } = await loginAs("student");
    await PlacementApplication.collection.insertOne({
      user: user._id,
      job: job._id,
      applicationStatus: "Interview",
      notes: "",
      timeline: [
        { status: "Applied", at: new Date(Date.now() - 2000) },
        { status: "Interview", at: new Date(Date.now() - 1000) },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const feed = (await api().get("/api/placement/updates").set(auth)).body.data;
    expect(feed.map((u) => u.status)).toEqual(["Interview"]);
    const tracker = (await api().get("/api/placement/applications").set(auth)).body.data[0];
    expect(tracker.timeline.map((t) => t.by)).toEqual(["student", "recruiter"]);
  });
});

describe("v3 job decoration", () => {
  it("Job.application includes currentRound", async () => {
    const job = await makeJob({ rounds: ROUNDS });
    const admin = await loginAs("admin");
    const s = await loginAs("student");
    const app = (await post(s.auth, { jobId: String(job._id), action: "apply" })).body.data;
    let j = (await api().get(`/api/jobs/${job._id}`).set(s.auth)).body.data;
    expect(j.application).toEqual({ _id: app._id, applicationStatus: "Applied", currentRound: null });
    await adminPatch(admin.auth, app._id, { applicationStatus: "Shortlisted" });
    await adminPatch(admin.auth, app._id, { applicationStatus: "Interview", round: 2 });
    j = (await api().get(`/api/jobs/${job._id}`).set(s.auth)).body.data;
    expect(j.application).toEqual({ _id: app._id, applicationStatus: "Interview", currentRound: 2 });
  });
});
