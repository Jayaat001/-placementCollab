const { api, loginAs, makeJob, makePracticeSet, makeResource } = require("./helpers");

describe("v2 student dashboard", () => {
  it("adds practice stats, upcoming deadlines (with application) and counts job applications in the tracker", async () => {
    const jobs = [];
    for (const d of [9, 2, 30, 5, 14]) jobs.push(await makeJob({ title: `Due in ${d}`, deadlineInDays: d }));
    await makeJob({ title: "Closed", deadlineInDays: -1 });
    const set = await makePracticeSet({ slug: "dash" });
    const r = await makeResource();
    const { auth } = await loginAs("student");

    const before = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(before.practice).toEqual({ attempts: 0, avgPercent: 0 });
    expect(before.nextSteps.map((s) => s.link)).toEqual(expect.arrayContaining(["/student/jobs"]));

    const app = (await api().post("/api/placement/applications").set(auth).send({ jobId: String(jobs[1]._id), applicationStatus: "Applied" })).body.data;
    await api().post("/api/placement/applications").set(auth).send({ jobId: String(jobs[0]._id) });
    await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id), applicationStatus: "Interview" });
    const answers = set.questions.map((q, i) => ({ questionId: q._id, selectedIndex: i === 0 ? q.answerIndex : null })); // 25%
    await api().post("/api/practice/sets/dash/attempts").set(auth).send({ answers });
    await api().post("/api/practice/sets/dash/attempts").set(auth).send({ answers: set.questions.map((q) => ({ questionId: q._id, selectedIndex: q.answerIndex })) }); // 100%

    const d = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(d.practice).toEqual({ attempts: 2, avgPercent: 63 }); // (25 + 100) / 2 = 62.5
    expect(d.upcomingDeadlines.map((j) => j.title)).toEqual(["Due in 2", "Due in 5", "Due in 9", "Due in 14"]);
    expect(d.upcomingDeadlines[0]).toMatchObject({ status: "open", application: { _id: app._id, applicationStatus: "Applied" }, applicantCount: 1 });
    expect(d.upcomingDeadlines[1].application).toBeNull();
    expect(d.placement).toEqual({ tracked: 3, byStatus: { Saved: 1, Applied: 1, Shortlisted: 0, Interview: 1, Selected: 0, Rejected: 0, Withdrawn: 0 } });
    expect(d.nextSteps.map((s) => s.link)).not.toContain("/student/jobs");
    expect(d.nextSteps.map((s) => s.link)).not.toContain("/student/practice");
    // practice_completed counts as study activity
    expect(d.recentActivity.filter((a) => a.activityType === "practice_completed")).toHaveLength(2);
  });

  it("suggests a practice test when sets exist and none were attempted", async () => {
    await makePracticeSet();
    const { auth } = await loginAs("student");
    const d = (await api().get("/api/dashboard/student").set(auth)).body.data;
    expect(d.nextSteps.map((s) => s.link)).toContain("/student/practice");
    expect(d.upcomingDeadlines).toEqual([]);
  });
});

describe("v2 user dashboard", () => {
  it("returns the 4 newest open jobs with bookmark state", async () => {
    const created = [];
    for (let i = 0; i < 5; i++) created.push(await makeJob({ title: `Job ${i}`, createdAt: new Date(Date.now() - (10 - i) * 60000) }));
    await makeJob({ title: "Closed newest", deadlineInDays: -1 });
    const { auth } = await loginAs("user");
    await api().post("/api/bookmarks/toggle").set(auth).send({ resourceType: "job", resourceId: String(created[4]._id) });

    const d = (await api().get("/api/dashboard/user").set(auth)).body.data;
    expect(d.latestJobs.map((j) => j.title)).toEqual(["Job 4", "Job 3", "Job 2", "Job 1"]);
    expect(d.latestJobs[0]).toMatchObject({ bookmarked: true, application: null, status: "open" });
  });
});
