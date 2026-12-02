const { api, loginAs, makeTopic, makeDSAQuestion, makeInterviewQuestion, makePath, makeLearningTopic, makeResource, validResume } = require("./helpers");
const Activity = require("../src/models/Activity");
const Bookmark = require("../src/models/Bookmark");
const { readinessScore } = require("../src/utils/resume");

const DAY = 24 * 60 * 60 * 1000;
const utcDay = (d) => new Date(d).toISOString().slice(0, 10);

describe("readinessScore()", () => {
  it("weights 35/25/20/20 and rounds", () => {
    expect(readinessScore({ dsaPct: 100, interviewPct: 100, resumePct: 100, learningPct: 100 })).toBe(100);
    expect(readinessScore({ dsaPct: 0, interviewPct: 0, resumePct: 0, learningPct: 0 })).toBe(0);
    expect(readinessScore({ dsaPct: 50, interviewPct: 50, resumePct: 100, learningPct: 25 })).toBe(55);
    expect(readinessScore({ dsaPct: 33.3333, interviewPct: 0, resumePct: 0, learningPct: 0 })).toBe(12);
  });
});

describe("GET /api/dashboard/student", () => {
  it("returns zeroed metrics and starter next steps for a new student", async () => {
    await makeDSAQuestion();
    const { auth } = await loginAs("student");
    const res = await api().get("/api/dashboard/student").set(auth);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d).toMatchObject({
      dsa: { solved: 0, total: 1 },
      interview: { completed: 0, total: 0 },
      learning: { completed: 0, total: 0 },
      resumeCompletion: 0,
      placement: { tracked: 0, byStatus: { Saved: 0, Applied: 0, Shortlisted: 0, Interview: 0, Selected: 0, Rejected: 0, Withdrawn: 0 } },
      readiness: 0,
    });
    expect(d.weeklyActivity).toHaveLength(7);
    expect(d.weeklyActivity.every((w) => w.count === 0)).toBe(true);
    expect(d.recentActivity).toEqual([]); // login is not shown
    expect(d.nextSteps.length).toBeGreaterThan(0);
    expect(d.nextSteps.length).toBeLessThanOrEqual(4);
    expect(d.nextSteps[0]).toEqual({ label: "Build your resume", link: "/student/resume" });
  });

  it("computes counts, readiness, weekly and recent activity from real data", async () => {
    const topic = await makeTopic();
    const dsa = [];
    for (let i = 0; i < 4; i++) dsa.push(await makeDSAQuestion({ topic: topic._id }));
    const iq = [await makeInterviewQuestion(), await makeInterviewQuestion()];
    const path = await makePath();
    const lt = [];
    for (let i = 0; i < 4; i++) lt.push(await makeLearningTopic({ path: path._id, order: i }));
    const resources = [await makeResource(), await makeResource(), await makeResource()];

    const { user, auth } = await loginAs("student");
    const other = await loginAs("student");
    await api().put(`/api/dsa/progress/${dsa[0]._id}`).set(auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${dsa[1]._id}`).set(auth).send({ status: "Solved" });
    await api().put(`/api/dsa/progress/${dsa[2]._id}`).set(auth).send({ status: "Attempted" });
    await api().put(`/api/dsa/progress/${dsa[3]._id}`).set(other.auth).send({ status: "Solved" });
    await api().put(`/api/interview/progress/${iq[0]._id}`).set(auth).send({ completed: true });
    await api().put(`/api/learning/progress/${lt[0]._id}`).set(auth).send({ completed: true });
    await api().post("/api/resumes").set(auth).send(validResume()); // 100%
    await api().post("/api/resumes").set(auth).send({ personalInfo: { fullName: "A", email: "a@b.co" } }); // 25%
    const a1 = (await api().post("/api/placement/applications").set(auth).send({ resourceId: String(resources[0]._id) })).body.data;
    await api().post("/api/placement/applications").set(auth).send({ resourceId: String(resources[1]._id), applicationStatus: "Applied" });
    await api().post("/api/placement/applications").set(auth).send({ resourceId: String(resources[2]._id), applicationStatus: "Applied" });
    await api().patch(`/api/placement/applications/${a1._id}`).set(auth).send({ applicationStatus: "Interview" });

    // Activity outside "today": 3 days ago counts, 10 days ago does not
    await Activity.create({ user: user._id, activityType: "dsa_solved", timestamp: new Date(Date.now() - 3 * DAY) });
    await Activity.create({ user: user._id, activityType: "dsa_solved", timestamp: new Date(Date.now() - 10 * DAY) });

    const res = await api().get("/api/dashboard/student").set(auth);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.dsa).toEqual({ solved: 2, total: 4 });
    expect(d.interview).toEqual({ completed: 1, total: 2 });
    expect(d.learning).toEqual({ completed: 1, total: 4 });
    expect(d.resumeCompletion).toBe(100);
    expect(d.placement).toEqual({ tracked: 3, byStatus: { Saved: 0, Applied: 2, Shortlisted: 0, Interview: 1, Selected: 0, Rejected: 0, Withdrawn: 0 } });
    // round(0.35*50 + 0.25*50 + 0.20*100 + 0.20*25) = 55
    expect(d.readiness).toBe(55);

    const today = utcDay(Date.now());
    expect(d.weeklyActivity).toHaveLength(7);
    expect(d.weeklyActivity[6].date).toBe(today);
    expect(d.weeklyActivity[0].date).toBe(utcDay(Date.now() - 6 * DAY));
    expect(d.weeklyActivity[6].day).toBe(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getUTCDay()]);
    // today: 2 dsa_solved + 1 interview + 1 learning + 2 resume_saved + 1 placement_updated = 7
    expect(d.weeklyActivity[6].count).toBe(7);
    expect(d.weeklyActivity.find((w) => w.date === utcDay(Date.now() - 3 * DAY)).count).toBe(1);
    expect(d.weeklyActivity.reduce((s, w) => s + w.count, 0)).toBe(8);

    expect(d.recentActivity).toHaveLength(9); // 7 today + 2 older (logins excluded)
    expect(d.recentActivity[0]).toEqual(
      expect.objectContaining({ _id: expect.any(String), activityType: "placement_updated", meta: expect.any(Object), timestamp: expect.any(String) })
    );
    expect(d.recentActivity.some((a) => a.activityType === "login")).toBe(false);
    const times = d.recentActivity.map((a) => new Date(a.timestamp).getTime());
    expect([...times].sort((x, y) => y - x)).toEqual(times);

    expect(d.nextSteps.length).toBeLessThanOrEqual(4);
    for (const s of d.nextSteps) expect(s).toEqual({ label: expect.any(String), link: expect.stringMatching(/^\/student\//) });
    expect(d.nextSteps.map((s) => s.link)).not.toContain("/student/resume"); // resume is 100%
  });

  it("limits recentActivity to the latest 10", async () => {
    const { user, auth } = await loginAs("student");
    for (let i = 0; i < 12; i++) {
      await Activity.create({ user: user._id, activityType: "dsa_solved", meta: { i }, timestamp: new Date(Date.now() - i * 60000) });
    }
    const res = await api().get("/api/dashboard/student").set(auth);
    expect(res.body.data.recentActivity).toHaveLength(10);
    expect(res.body.data.recentActivity.map((a) => a.meta.i)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/dashboard/student")).status).toBe(401);
    for (const role of ["user", "admin"]) {
      const { auth } = await loginAs(role);
      expect((await api().get("/api/dashboard/student").set(auth)).status).toBe(403);
    }
  });
});

describe("GET /api/dashboard/user", () => {
  it("returns featured resources, recommended paths, saved count and recent bookmarks", async () => {
    const cats = ["aptitude", "reasoning", "verbal", "technical", "hr", "company"];
    const resources = [];
    for (const category of cats) resources.push(await makeResource({ category }));
    const paths = [];
    for (let i = 0; i < 4; i++) paths.push(await makePath({ order: i + 1 }));
    const topics = [];
    for (const p of paths) topics.push(await makeLearningTopic({ path: p._id }), await makeLearningTopic({ path: p._id }));

    const { user, auth } = await loginAs("user");
    // In-progress path (#4) should be recommended first
    await api().put(`/api/learning/progress/${topics[6]._id}`).set(auth).send({ completed: true });
    for (let i = 0; i < 6; i++) {
      await Bookmark.create({ user: user._id, resourceType: "placement", resourceId: resources[i]._id, createdAt: new Date(Date.now() - (6 - i) * 1000) });
    }

    const res = await api().get("/api/dashboard/user").set(auth);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.featuredResources).toHaveLength(4);
    expect(new Set(d.featuredResources.map((r) => r.category)).size).toBe(4);
    expect(d.recommendedPaths).toHaveLength(3);
    expect(d.recommendedPaths[0]).toMatchObject({ _id: String(paths[3]._id), totalTopics: 2, completedTopics: 1 });
    expect(d.savedCount).toBe(6);
    expect(d.recentBookmarks).toHaveLength(5);
    expect(d.recentBookmarks[0].resourceId).toBe(String(resources[5]._id));
    expect(d.recentBookmarks[0]).toMatchObject({ resourceType: "placement", title: resources[5].companyName, subtitle: "SDE" });
    expect(d.learning).toEqual({ completed: 1, total: 8 });
  });

  it("returns 401 / 403", async () => {
    expect((await api().get("/api/dashboard/user")).status).toBe(401);
    const { auth } = await loginAs("student");
    expect((await api().get("/api/dashboard/user").set(auth)).status).toBe(403);
  });
});
