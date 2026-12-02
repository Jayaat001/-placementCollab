const { api, loginAs, makeJob, makePracticeSet, practiceQuestions } = require("./helpers");
const PlacementApplication = require("../src/models/PlacementApplication");
const PracticeAttempt = require("../src/models/PracticeAttempt");
const Bookmark = require("../src/models/Bookmark");
const Activity = require("../src/models/Activity");

const DAY = 24 * 60 * 60 * 1000;
const iso = (days) => new Date(Date.now() + days * DAY).toISOString();

const validJob = (over = {}) => ({
  company: "Northwind Systems",
  title: "Graduate Engineer",
  type: "Full-time",
  location: "Bengaluru",
  workMode: "Hybrid",
  ctc: "₹8 LPA",
  ctcLpa: 8,
  openings: 10,
  eligibility: { branches: ["CSE", "IT"], minCgpa: 7, batches: [2026] },
  skills: ["Java"],
  description: "d",
  responsibilities: ["Build things"],
  rounds: ["OA", "Tech", "HR"],
  deadline: iso(10),
  driveDate: iso(15),
  ...over,
});

let auth;
beforeEach(async () => {
  ({ auth } = await loginAs("admin"));
});

describe("admin jobs CRUD", () => {
  it("validates required fields with an errors map", async () => {
    const res = await api().post("/api/admin/jobs").set(auth).send({});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["company", "deadline", "location", "title", "type", "workMode"]);

    const bad = await api().post("/api/admin/jobs").set(auth).send(validJob({ type: "Contract", workMode: "Moon", deadline: "not-a-date" }));
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.errors).sort()).toEqual(["deadline", "type", "workMode"]);
  });

  it("creates, lists (status/type/q filters + applicantCount), updates and returns applicants", async () => {
    const created = await api().post("/api/admin/jobs").set(auth).send(validJob());
    expect(created.status).toBe(201);
    const job = created.body.data;
    expect(job).toMatchObject({ company: "Northwind Systems", isSample: true, status: "open", applicantCount: 0 });
    expect(new Date(job.deadline).toISOString()).toBe(job.deadline);

    await makeJob({ type: "Internship", deadlineInDays: -2, company: "Closed Co" });
    expect((await api().get("/api/admin/jobs").set(auth)).body.meta.total).toBe(2); // default status=all
    expect((await api().get("/api/admin/jobs?status=open").set(auth)).body.data.map((j) => j.company)).toEqual(["Northwind Systems"]);
    expect((await api().get("/api/admin/jobs?status=closed").set(auth)).body.data[0]).toMatchObject({ company: "Closed Co", status: "closed" });
    expect((await api().get("/api/admin/jobs?type=Internship").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/jobs?q=northwind").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/jobs?status=bad").set(auth)).status).toBe(400);
    expect((await api().get("/api/admin/jobs?type=bad").set(auth)).status).toBe(400);

    const s1 = await loginAs("student", { name: "Asha Rao" });
    const s2 = await loginAs("student", { name: "Ravi Kumar" });
    await api().post("/api/placement/applications").set(s1.auth).send({ jobId: job._id, applicationStatus: "Applied" });
    await api().post("/api/placement/applications").set(s2.auth).send({ jobId: job._id });

    const listed = (await api().get("/api/admin/jobs?status=open").set(auth)).body.data[0];
    expect(listed.applicantCount).toBe(2);

    const upd = await api().put(`/api/admin/jobs/${job._id}`).set(auth).send({ ctc: "₹9 LPA", deadline: iso(-1) });
    expect(upd.status).toBe(200);
    expect(upd.body.data).toMatchObject({ ctc: "₹9 LPA", status: "closed", applicantCount: 2 });
    expect((await api().put(`/api/admin/jobs/${job._id}`).set(auth).send({ company: "" })).status).toBe(400);

    // v3: AdminApplication shape, and Saved rows (Ravi's private shortlist) are excluded
    const applicants = await api().get(`/api/admin/jobs/${job._id}/applicants`).set(auth);
    expect(applicants.status).toBe(200);
    expect(applicants.body.data).toHaveLength(1);
    expect(applicants.body.data.map((a) => a.user.name)).toEqual(["Asha Rao"]);
    expect(Object.keys(applicants.body.data[0]).sort()).toEqual(["_id", "applicationStatus", "appliedAt", "currentRound", "job", "timeline", "updatedAt", "user"]);
    expect(Object.keys(applicants.body.data[0].user).sort()).toEqual(["_id", "email", "name"]);
    expect(Object.keys(applicants.body.data[0].job).sort()).toEqual(["_id", "company", "deadline", "rounds", "status", "title"]);
    expect((await api().get("/api/admin/jobs/64b000000000000000000000/applicants").set(auth)).status).toBe(404);
  });

  it("delete cascades applications and bookmarks", async () => {
    const job = await makeJob();
    const keep = await makeJob();
    const s = await loginAs("student");
    await api().post("/api/placement/applications").set(s.auth).send({ jobId: String(job._id) });
    await api().post("/api/placement/applications").set(s.auth).send({ jobId: String(keep._id) });
    await api().post("/api/bookmarks/toggle").set(s.auth).send({ resourceType: "job", resourceId: String(job._id) });

    expect((await api().delete(`/api/admin/jobs/${job._id}`).set(auth)).status).toBe(200);
    expect(await PlacementApplication.countDocuments({ job: job._id })).toBe(0);
    expect(await PlacementApplication.countDocuments({ job: keep._id })).toBe(1);
    expect(await Bookmark.countDocuments()).toBe(0);
    expect((await api().delete(`/api/admin/jobs/${job._id}`).set(auth)).status).toBe(404);
  });

  it("is admin only", async () => {
    const s = await loginAs("student");
    expect((await api().post("/api/admin/jobs").set(s.auth).send(validJob())).status).toBe(403);
    expect((await api().get("/api/admin/jobs/64b000000000000000000000/applicants").set(s.auth)).status).toBe(403);
  });
});

describe("admin practice sets CRUD", () => {
  it("creates with a generated slug and returns answers to the admin", async () => {
    const res = await api().post("/api/admin/practice/sets").set(auth).send({ title: "Logical Puzzles 1", category: "reasoning", difficulty: "Hard", durationMinutes: 12, questions: practiceQuestions(3) });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ slug: "logical-puzzles-1", questionCount: 3, attempts: 0 });
    expect(res.body.data.questions[1]).toMatchObject({ question: "Question 2?", answerIndex: 1, explanation: "Because 2" });

    // visible to students without answers
    const s = await loginAs("student");
    const pub = await api().get("/api/practice/sets/logical-puzzles-1").set(s.auth);
    expect(pub.status).toBe(200);
    expect(JSON.stringify(pub.body)).not.toMatch(/answerIndex/);
  });

  it("validates questions, options and answerIndex", async () => {
    const none = await api().post("/api/admin/practice/sets").set(auth).send({ title: "Empty", category: "aptitude" });
    expect(none.status).toBe(400);
    expect(none.body.errors.questions).toBeDefined();
    const empty = await api().post("/api/admin/practice/sets").set(auth).send({ title: "Empty", category: "aptitude", questions: [] });
    expect(empty.body.errors.questions).toBeDefined();

    const bad = await api()
      .post("/api/admin/practice/sets")
      .set(auth)
      .send({
        title: "Bad",
        category: "aptitude",
        questions: [
          { question: "Q1", options: ["A"], answerIndex: 0 },
          { question: "Q2", options: ["A", "B"], answerIndex: 2 },
          { question: "", options: ["A", "B", "C", "D", "E", "F", "G"], answerIndex: 0 },
        ],
      });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.errors).sort()).toEqual(["questions.0.options", "questions.1.answerIndex", "questions.2.options", "questions.2.question"]);

    const cat = await api().post("/api/admin/practice/sets").set(auth).send({ title: "Cat", category: "sports", questions: practiceQuestions(1) });
    expect(cat.status).toBe(400);
    expect(cat.body.errors.category).toBeDefined();
  });

  it("lists with category filter and q, updates, and delete cascades attempts", async () => {
    const set = await makePracticeSet({ title: "Verbal Basics", slug: "verbal-basics", category: "verbal" });
    await makePracticeSet({ category: "aptitude" });
    expect((await api().get("/api/admin/practice/sets?category=verbal").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/practice/sets?q=verbal").set(auth)).body.meta.total).toBe(1);
    expect((await api().get("/api/admin/practice/sets?category=x").set(auth)).status).toBe(400);

    const s = await loginAs("student");
    await api().post("/api/practice/sets/verbal-basics/attempts").set(s.auth).send({ answers: [] });
    expect((await api().get("/api/admin/practice/sets?category=verbal").set(auth)).body.data[0].attempts).toBe(1);

    const upd = await api().put(`/api/admin/practice/sets/${set._id}`).set(auth).send({ questions: [{ question: "Only", options: ["Yes", "No"], answerIndex: 0 }] });
    expect(upd.status).toBe(200);
    expect(upd.body.data.questionCount).toBe(1);
    expect((await api().put(`/api/admin/practice/sets/${set._id}`).set(auth).send({ questions: [] })).status).toBe(400);
    // past attempts keep their snapshot
    expect((await PracticeAttempt.findOne().lean()).total).toBe(4);

    expect((await api().delete(`/api/admin/practice/sets/${set._id}`).set(auth)).status).toBe(200);
    expect(await PracticeAttempt.countDocuments()).toBe(0);
  });
});

describe("admin v2 overview, analytics and user cascade", () => {
  it("overview includes jobs, applications and practice counts", async () => {
    const open = await makeJob();
    await makeJob({ deadlineInDays: -1 });
    const set = await makePracticeSet({ slug: "ov" });
    const s = await loginAs("student");
    await api().post("/api/placement/applications").set(s.auth).send({ jobId: String(open._id) });
    await api().post(`/api/practice/sets/${set.slug}/attempts`).set(s.auth).send({ answers: [] });

    const d = (await api().get("/api/admin/overview").set(auth)).body.data;
    expect(d).toMatchObject({ jobs: 2, openJobs: 1, applications: 1, practiceSets: 1, practiceAttempts: 1 });
    // The student's row is only Saved, which is private and not part of the recruiter pipeline
    expect(d.applicationsByStatus).toEqual({ Applied: 0, Shortlisted: 0, Interview: 0, Selected: 0, Rejected: 0, Withdrawn: 0 });

    const s2 = await loginAs("student");
    await api().post("/api/placement/applications").set(s2.auth).send({ jobId: String(open._id), action: "apply" });
    const d2 = (await api().get("/api/admin/overview").set(auth)).body.data;
    expect(d2.applicationsByStatus.Applied).toBe(1);
  });

  it("analytics counts Practice engagement", async () => {
    const set = await makePracticeSet({ slug: "an" });
    const s = await loginAs("student");
    await api().post(`/api/practice/sets/${set.slug}/attempts`).set(s.auth).send({ answers: [] });
    const d = (await api().get("/api/admin/analytics").set(auth)).body.data;
    expect(d.moduleEngagement.find((m) => m.module === "Practice")).toEqual({ module: "Practice", count: 1 });
    expect(d.dailyActivity.at(-1).count).toBe(1);
  });

  it("deleting a user removes their practice attempts and job applications", async () => {
    const set = await makePracticeSet({ slug: "del" });
    const job = await makeJob();
    const s = await loginAs("student");
    await api().post(`/api/practice/sets/${set.slug}/attempts`).set(s.auth).send({ answers: [] });
    await api().post("/api/placement/applications").set(s.auth).send({ jobId: String(job._id) });

    expect((await api().delete(`/api/admin/users/${s.user._id}`).set(auth)).status).toBe(200);
    expect(await PracticeAttempt.countDocuments()).toBe(0);
    expect(await PlacementApplication.countDocuments()).toBe(0);
    expect(await Activity.countDocuments({ user: s.user._id })).toBe(0);
  });
});
