const { api, loginAs, makeJob, validResume } = require("./helpers");
const Activity = require("../src/models/Activity");
const { applicationSteps } = require("../src/controllers/DashboardController");

const DAY = 24 * 60 * 60 * 1000;

describe("v3 student dashboard", () => {
  it("adds Shortlisted/Withdrawn to byStatus, recentUpdates (<=5) and application-aware next steps", async () => {
    const admin = await loginAs("admin");
    const { user, auth } = await loginAs("student");
    const soon = await makeJob({ company: "Nimbusfield Cloud", deadlineInDays: 3 });
    const later = await makeJob({ company: "Pinecrest EdTech", deadlineInDays: 30 });
    const iv = await makeJob({ company: "Northwind Systems", rounds: ["Online assessment", "Technical interview 1", "HR interview"] });
    const sl = await makeJob({ company: "Lanternstone Fintech", rounds: ["Group discussion", "HR interview"] });
    const wd = await makeJob({ company: "Bayleaf Logistics" });

    await api().post("/api/placement/applications").set(auth).send({ jobId: String(soon._id) });
    await api().post("/api/placement/applications").set(auth).send({ jobId: String(later._id) });
    const a = (await api().post("/api/placement/applications").set(auth).send({ jobId: String(iv._id), action: "apply" })).body.data;
    const b = (await api().post("/api/placement/applications").set(auth).send({ jobId: String(sl._id), action: "apply" })).body.data;
    const c = (await api().post("/api/placement/applications").set(auth).send({ jobId: String(wd._id), action: "apply" })).body.data;
    await api().patch(`/api/placement/applications/${c._id}`).set(auth).send({ action: "withdraw" });

    const p = (id, body) => api().patch(`/api/admin/applications/${id}`).set(admin.auth).send(body);
    await p(a._id, { applicationStatus: "Shortlisted" });
    await p(a._id, { applicationStatus: "Interview", round: 0 });
    await p(a._id, { applicationStatus: "Interview", round: 1, message: "Technical interview 1 on Monday (sample)" });
    await p(b._id, { applicationStatus: "Shortlisted" });
    await p(b._id, { applicationStatus: "Applied" }); // correction
    await p(b._id, { applicationStatus: "Shortlisted", message: "GD on Friday (sample)" });

    const d = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(d.placement).toEqual({ tracked: 5, byStatus: { Saved: 2, Applied: 0, Shortlisted: 1, Interview: 1, Selected: 0, Rejected: 0, Withdrawn: 1 } });

    expect(d.recentUpdates).toHaveLength(5);
    expect(d.recentUpdates[0]).toEqual({
      applicationId: b._id,
      job: { _id: String(sl._id), company: "Lanternstone Fintech", title: "Software Engineer" },
      status: "Shortlisted",
      at: expect.any(String),
      round: null,
      roundName: null,
      message: "GD on Friday (sample)",
    });

    expect(d.nextSteps.length).toBeLessThanOrEqual(4);
    expect(d.nextSteps.slice(0, 3)).toEqual([
      { label: "Prepare for Technical interview 1 at Northwind Systems", link: "/student/interview" },
      { label: "Prepare for Group discussion at Lanternstone Fintech", link: "/student/interview" },
      { label: "Apply to Nimbusfield Cloud — closes in 3 days", link: `/student/jobs/${soon._id}` },
    ]);
    expect(d.nextSteps.some((s) => s.label.includes("Pinecrest"))).toBe(false); // not closing soon
    // existing step types still fill the remaining slot
    expect(d.nextSteps[3]).toEqual({ label: "Build your resume", link: "/student/resume" });

    // recruiter updates are shown in recent activity but are not the student's own study activity
    expect(d.recentActivity.some((x) => x.activityType === "application_updated")).toBe(true);
    const weekly = d.weeklyActivity.reduce((n, w) => n + w.count, 0);
    expect(weekly).toBe(await Activity.countDocuments({ user: user._id, activityType: "placement_updated" }));
  });

  it("keeps the v2 steps when there are no applications", async () => {
    await makeJob();
    const { auth } = await loginAs("student");
    await api().post("/api/resumes").set(auth).send(validResume());
    const d = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(d.recentUpdates).toEqual([]);
    expect(d.nextSteps.map((s) => s.link)).toContain("/student/jobs");
  });
});

describe("applicationSteps()", () => {
  const now = new Date("2026-12-02T10:00:00Z");
  const job = (over) => ({ _id: "j1", company: "Acme", rounds: ["Online coding test", "Technical interview"], deadline: new Date(now.getTime() + 10 * DAY), ...over });

  it("links assessment-style rounds to practice and others to interview prep", () => {
    const steps = applicationSteps(
      [
        { applicationStatus: "Shortlisted", job: job({ company: "A" }), updatedAt: now },
        { applicationStatus: "Interview", currentRound: 1, job: job({ company: "B" }), updatedAt: now },
      ],
      now
    );
    expect(steps).toEqual([
      { label: "Prepare for Technical interview at B", link: "/student/interview" },
      { label: "Prepare for Online coding test at A", link: "/student/practice" },
    ]);
  });

  it("caps prepare and apply steps at 2 each, soonest deadline first, singular 'day'", () => {
    const saved = (company, days) => ({ applicationStatus: "Saved", job: job({ company, _id: company, deadline: new Date(now.getTime() + days * DAY) }) });
    const steps = applicationSteps([saved("C", 5), saved("A", 0.5), saved("B", 2), saved("Late", 8), saved("Gone", -1)], now);
    expect(steps).toEqual([
      { label: "Apply to A — closes in 1 day", link: "/student/jobs/A" },
      { label: "Apply to B — closes in 2 days", link: "/student/jobs/B" },
    ]);
  });

  it("falls back to a generic round name when the job has no rounds", () => {
    const steps = applicationSteps([{ applicationStatus: "Interview", currentRound: 0, job: job({ rounds: [] }), updatedAt: now }], now);
    expect(steps).toEqual([{ label: "Prepare for your interview at Acme", link: "/student/interview" }]);
  });
});
