/**
 * Idempotent seed: upserts by natural key and never deletes anything.
 *
 *   const { seed } = require("./src/seeders/seed");
 *   await seed();               // assumes mongoose is already connected
 *
 * CLI: `npm run seed` (loads .env, connects with MONGO_URI, seeds, disconnects).
 */
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const DSATopic = require("../models/DSATopic");
const DSAQuestion = require("../models/DSAQuestion");
const DSAProgress = require("../models/DSAProgress");
const InterviewCategory = require("../models/InterviewCategory");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewProgress = require("../models/InterviewProgress");
const LearningPath = require("../models/LearningPath");
const LearningTopic = require("../models/LearningTopic");
const LearningProgress = require("../models/LearningProgress");
const PlacementResource = require("../models/PlacementResource");
const PlacementApplication = require("../models/PlacementApplication");
const Resume = require("../models/Resume");
const Bookmark = require("../models/Bookmark");
const Activity = require("../models/Activity");
const Job = require("../models/Job");
const PracticeSet = require("../models/PracticeSet");
const PracticeAttempt = require("../models/PracticeAttempt");
const CodeDraft = require("../models/CodeDraft");
const { resumeCompletion } = require("../utils/resume");
const { gradeAttempt } = require("../utils/practice");
const { DAY_MS, startOfUTCDay } = require("../utils/dates");
const { dropStaleIndexes, dropLegacyApplicationIndex, migrateFields, migrateRefs } = require("./migrateLegacy");

const dsaData = require("./data/dsa");
const interviewData = require("./data/interview");
const learningData = require("./data/learning");
const placementData = require("./data/placement");
const jobsData = require("./data/jobs");
const practiceData = require("./data/practice");

const DEMO_PASSWORD = "Demo@123";
const DEMO_ACCOUNTS = [
  { email: "student@demo.dev", name: "Demo Student", role: "student" },
  { email: "user@demo.dev", name: "Demo User", role: "user" },
  { email: "admin@demo.dev", name: "Demo Admin", role: "admin" },
];

const SAMPLE_USERS = [
  ["Aarav Sharma", "student"],
  ["Diya Patel", "student"],
  ["Rohan Verma", "user"],
  ["Ananya Iyer", "student"],
  ["Kabir Singh", "student"],
  ["Meera Nair", "user"],
  ["Vihaan Gupta", "student"],
  ["Isha Reddy", "student"],
  ["Arjun Mehta", "user"],
  ["Sneha Joshi", "student"],
  ["Aditya Rao", "student"],
  ["Priya Desai", "user"],
];

// Content upsert: refreshes the content fields, keeps the _id stable
const upsertOp = (filter, set) => ({ updateOne: { filter, update: { $set: set }, upsert: true } });

// Insert-only upsert with explicit timestamps (keeps the doc unchanged on re-runs)
const insertOnceOp = (filter, doc, at) => ({
  updateOne: {
    filter,
    update: { $setOnInsert: { ...doc, createdAt: at, updatedAt: at } },
    upsert: true,
    timestamps: false,
  },
});

// Activities are keyed by meta.seedKey so re-runs never duplicate them
const activityOp = (user, activityType, seedKey, at, meta = {}) => {
  const setOnInsert = { timestamp: at, createdAt: at, updatedAt: at };
  for (const [k, v] of Object.entries(meta)) setOnInsert[`meta.${k}`] = v;
  return {
    updateOne: {
      filter: { user, activityType, "meta.seedKey": seedKey },
      update: { $setOnInsert: setOnInsert },
      upsert: true,
      timestamps: false,
    },
  };
};

// A point in time `daysAgo` days before today (UTC) at a given hour
const at = (now, daysAgo, hour = 10) => new Date(startOfUTCDay(now).getTime() - daysAgo * DAY_MS + hour * 60 * 60 * 1000);

async function seedUsers(now) {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const demoCreated = at(now, 30, 9);

  await User.bulkWrite(
    DEMO_ACCOUNTS.map((a) =>
      insertOnceOp({ email: a.email }, { name: a.name, email: a.email, role: a.role, password: hash, isActive: true, avatar: "" }, demoCreated)
    )
  );

  // ~12 sample users spread over the last 6 months
  await User.bulkWrite(
    SAMPLE_USERS.map(([name, role], i) => {
      const email = `${name.toLowerCase().replace(/ /g, ".")}@sample.dev`;
      const created = at(now, 5 + i * 14, 8 + (i % 8));
      return insertOnceOp({ email }, { name, email, role, password: hash, isActive: true, avatar: "" }, created);
    })
  );

  const demo = {};
  for (const a of DEMO_ACCOUNTS) demo[a.role] = await User.findOne({ email: a.email }).lean();
  const samples = await User.find({ email: /@sample\.dev$/ }).sort({ createdAt: 1 }).lean();
  return { demo, samples };
}

async function seedDSA() {
  await DSATopic.bulkWrite(
    dsaData.topics.map((t, i) => upsertOp({ slug: t.slug }, { topicName: t.topicName, description: t.description, order: i + 1 }))
  );
  const topics = await DSATopic.find({ slug: { $in: dsaData.topics.map((t) => t.slug) } }).lean();
  const topicBySlug = new Map(topics.map((t) => [t.slug, t._id]));

  const ops = [];
  for (const [slug, list] of Object.entries(dsaData.questions)) {
    for (const q of list) {
      ops.push(
        upsertOp(
          { title: q.title },
          { topic: topicBySlug.get(slug), description: q.description, difficulty: q.difficulty, solution: q.solution, problemLink: q.problemLink || "", tags: q.tags || [] }
        )
      );
    }
  }
  await DSAQuestion.bulkWrite(ops);

  // Ordered like the data file: topic order, then listed order
  const byTitle = new Map((await DSAQuestion.find({ title: { $in: ops.map((o) => o.updateOne.filter.title) } }).lean()).map((q) => [q.title, q]));
  return dsaData.topics.map((t) => (dsaData.questions[t.slug] || []).map((q) => byTitle.get(q.title)));
}

async function seedInterview() {
  await InterviewCategory.bulkWrite(
    interviewData.categories.map((c, i) => upsertOp({ slug: c.slug }, { categoryName: c.categoryName, order: i + 1 }))
  );
  const cats = await InterviewCategory.find({ slug: { $in: interviewData.categories.map((c) => c.slug) } }).lean();
  const catBySlug = new Map(cats.map((c) => [c.slug, c._id]));

  const ops = [];
  for (const [slug, list] of Object.entries(interviewData.questions)) {
    for (const q of list) {
      ops.push(upsertOp({ question: q.question }, { category: catBySlug.get(slug), answer: q.answer, difficulty: q.difficulty }));
    }
  }
  await InterviewQuestion.bulkWrite(ops);
  const byText = new Map((await InterviewQuestion.find({ question: { $in: ops.map((o) => o.updateOne.filter.question) } }).lean()).map((q) => [q.question, q]));
  return interviewData.categories.map((c) => (interviewData.questions[c.slug] || []).map((q) => byText.get(q.question)));
}

async function seedLearning() {
  await LearningPath.bulkWrite(
    learningData.paths.map((p, i) => upsertOp({ slug: p.slug }, { language: p.language, overview: p.overview, roadmap: p.roadmap, order: i + 1 }))
  );
  const paths = await LearningPath.find({ slug: { $in: learningData.paths.map((p) => p.slug) } }).lean();
  const pathBySlug = new Map(paths.map((p) => [p.slug, p._id]));

  const ops = [];
  for (const p of learningData.paths) {
    p.topics.forEach((t, i) => {
      ops.push(upsertOp({ path: pathBySlug.get(p.slug), title: t.title }, { notes: t.notes, exercises: t.exercises, order: i + 1 }));
    });
  }
  await LearningTopic.bulkWrite(ops);

  const result = {};
  for (const p of learningData.paths) {
    result[p.slug] = await LearningTopic.find({ path: pathBySlug.get(p.slug) }).sort({ order: 1 }).lean();
  }
  return result;
}

async function seedPlacement() {
  await PlacementResource.bulkWrite(
    placementData.resources.map((r) =>
      upsertOp({ companyName: r.companyName, role: r.role }, { description: r.description, category: r.category, isSample: true })
    )
  );
  const all = await PlacementResource.find({ isSample: true }).lean();
  const key = (r) => `${r.companyName}|${r.role}`;
  const map = new Map(all.map((r) => [key(r), r]));
  return placementData.resources.map((r) => map.get(key(r)));
}

// v2: sample jobs. Content is refreshed on every run; deadline/driveDate are
// recomputed relative to `now` only for sample jobs (an admin may have edited others).
async function seedJobs(now) {
  const ops = [];
  jobsData.jobs.forEach((j, i) => {
    const { deadlineInDays, driveInDays, ...content } = j;
    const deadline = at(now, -deadlineInDays, 18);
    const driveDate = driveInDays == null ? null : at(now, -(deadlineInDays + driveInDays), 10);
    const filter = { company: j.company, title: j.title };
    const postedAt = at(now, 2 + ((i * 3) % 20), 9 + (i % 6));
    ops.push({
      updateOne: {
        filter,
        update: { $set: { ...content, updatedAt: now }, $setOnInsert: { deadline, driveDate, isSample: true, createdAt: postedAt } },
        upsert: true,
        timestamps: false,
      },
    });
    ops.push({ updateOne: { filter: { ...filter, isSample: true }, update: { $set: { deadline, driveDate } }, timestamps: false } });
  });
  await Job.bulkWrite(ops, { ordered: true });
  const all = await Job.find({ $or: jobsData.jobs.map((j) => ({ company: j.company, title: j.title })) }).lean();
  const map = new Map(all.map((j) => [`${j.company}|${j.title}`, j]));
  return jobsData.jobs.map((j) => map.get(`${j.company}|${j.title}`));
}

// v2: practice sets, upserted by slug (answer keys validated by toQuestions)
async function seedPractice() {
  await PracticeSet.bulkWrite(
    practiceData.sets.map((s, i) =>
      upsertOp(
        { slug: s.slug },
        {
          title: s.title,
          category: s.category,
          difficulty: s.difficulty,
          durationMinutes: s.durationMinutes,
          description: s.description,
          order: i + 1,
          questions: practiceData.toQuestions(s),
        }
      )
    )
  );
  const sets = await PracticeSet.find({ slug: { $in: practiceData.sets.map((s) => s.slug) } }).lean();
  const bySlug = new Map(sets.map((s) => [s.slug, s]));
  return practiceData.sets.map((s) => bySlug.get(s.slug));
}

// v2: practice attempts for the demo student (only if they have none)
async function seedDemoStudentV2(now, student, { practice }) {
  const uid = student._id;
  const activityOps = [];

  // Job applications are seeded (or upgraded) by seedDemoApplications (v3)

  if (!(await PracticeAttempt.exists({ user: uid }))) {
    // [set index, number answered correctly, days ago, seconds taken]
    const plan = [
      [0, 8, 9, 610],
      [3, 6, 4, 540],
      [7, 7, 1, 905],
    ];
    const ops = [];
    for (const [idx, correctCount, daysAgo, timeTakenSec] of plan) {
      const set = practice[idx];
      if (!set) continue;
      // First `correctCount` answers right, the next one skipped, the rest wrong
      const answers = set.questions.map((qn, i) => ({
        questionId: qn._id,
        selectedIndex: i < correctCount ? qn.answerIndex : i === correctCount ? null : (qn.answerIndex + 1) % qn.options.length,
      }));
      const result = gradeAttempt(set, answers);
      const when = at(now, daysAgo, 19);
      ops.push(insertOnceOp({ user: uid, practiceSet: set._id, createdAt: when }, { user: uid, practiceSet: set._id, timeTakenSec, ...result }, when));
      activityOps.push(
        activityOp(uid, "practice_completed", `demo-practice-${set.slug}`, when, { slug: set.slug, title: set.title, score: result.score, total: result.total })
      );
    }
    if (ops.length) await PracticeAttempt.bulkWrite(ops);
  }

  if (activityOps.length) await Activity.bulkWrite(activityOps);
}

/* ------------------------------------------------ v3 application stories */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
const roundLabel = (job, i) => (job.rounds || [])[i] || `Round ${i + 1}`;
// "Technical interview" -> "technical interview", but keep acronyms such as "HR interview"
const lower = (s) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/**
 * Builds a realistic v3 history for one job application, ending in `target`.
 * Recruiter steps carry clearly-labelled sample messages. `round` is the interview round
 * reached (Interview/Rejected); Selected goes through every round.
 * Returns { applicationStatus, currentRound, timeline }.
 */
function applicationStory(now, job, target, { round = null, startDaysAgo = 10 } = {}) {
  const rounds = (job.rounds || []).length;
  const last = Math.max(rounds - 1, 0);
  const steps = [["Saved", "student"]];
  if (target !== "Saved") steps.push(["Applied", "student"]);
  const throughRound = target === "Selected" ? last : round;
  const reachesShortlist = ["Shortlisted", "Interview", "Selected", "Withdrawn"].includes(target) || (target === "Rejected" && round !== null);
  if (reachesShortlist) steps.push(["Shortlisted", "recruiter"]);
  if (Number.isInteger(throughRound) && rounds > 0 && ["Interview", "Selected", "Rejected"].includes(target)) {
    for (let r = 0; r <= Math.min(throughRound, last); r++) steps.push(["Interview", "recruiter", r]);
  }
  if (target === "Selected" || target === "Rejected") steps.push([target, "recruiter", target === "Rejected" ? round : null]);
  if (target === "Withdrawn") steps.push(["Withdrawn", "student"]);

  // Spread the steps evenly (and in order) from `startDaysAgo` 09:00 to yesterday 18:00 (UTC)
  const start = at(now, Math.max(startDaysAgo, 1), 9).getTime();
  const span = Math.max(at(now, 1, 18).getTime() - start, 0);
  let currentRound = null;
  const timeline = steps.map(([status, by, r], i) => {
    const when = new Date(steps.length > 1 ? start + Math.round((span * i) / (steps.length - 1)) : start);
    const event = shortDate(new Date(when.getTime() + 3 * DAY_MS));
    const entry = { status, at: when, by };
    if (status === "Shortlisted") {
      entry.message = `Shortlisted for the ${lower(roundLabel(job, 0))} on ${event} — check your email for the link (sample)`;
    } else if (status === "Interview") {
      currentRound = r;
      entry.round = r;
      entry.roundName = roundLabel(job, r);
      entry.message =
        r === 0
          ? `${roundLabel(job, 0)} scheduled for ${event}, 10:00 AM IST. Keep your college ID handy (sample)`
          : `You cleared the ${lower(roundLabel(job, r - 1))}. ${roundLabel(job, r)} on ${event}, 2:30 PM IST (sample)`;
    } else if (status === "Rejected") {
      if (Number.isInteger(r)) {
        currentRound = r;
        entry.round = r;
        entry.roundName = roundLabel(job, r);
        entry.message = `Thank you for your time. We won't be moving forward after the ${lower(roundLabel(job, r))} (sample)`;
      } else {
        entry.message = "Thank you for applying. Your profile wasn't shortlisted for this drive (sample)";
      }
    } else if (status === "Selected") {
      entry.message = "Congratulations! You have been selected. Offer details will follow by email (sample)";
    }
    return entry;
  });
  return { applicationStatus: timeline[timeline.length - 1].status, currentRound, timeline };
}

// True once a user's applications have v3 history (seeded or made by a recruiter through the API)
const hasV3History = async (userId) =>
  !!(
    (await Activity.exists({ user: userId, activityType: "application_updated" })) ||
    (await PlacementApplication.exists({
      user: userId,
      job: { $type: "objectId" },
      timeline: {
        $elemMatch: {
          $or: [{ status: { $in: ["Shortlisted", "Withdrawn"] } }, { by: "recruiter", $or: [{ message: { $exists: true } }, { round: { $exists: true } }] }],
        },
      },
    }))
  );

/**
 * Upserts {user, job} rows to the given stories. Existing rows for those jobs are
 * rewritten in place (no duplicates; notes are kept), missing ones are created.
 * Recruiter steps also log `application_updated` for the student (keyed by seedKey).
 */
async function writeStories(now, userId, plan, { studentActivityPrefix } = {}) {
  const ops = [];
  const activityOps = [];
  for (const { job, target, notes = "", ...opts } of plan) {
    const story = applicationStory(now, job, target, opts);
    const { timeline } = story;
    ops.push({
      updateOne: {
        filter: { user: userId, job: job._id },
        update: {
          $set: { applicationStatus: story.applicationStatus, currentRound: story.currentRound, timeline, updatedAt: timeline[timeline.length - 1].at },
          $setOnInsert: { user: userId, job: job._id, notes, createdAt: timeline[0].at },
        },
        upsert: true,
        timestamps: false,
      },
    });
    timeline.forEach((t, i) => {
      if (t.by === "recruiter") {
        activityOps.push(
          activityOp(userId, "application_updated", `seed-app-${job._id}-${i}`, t.at, {
            jobId: job._id,
            company: job.company,
            title: job.title,
            status: t.status,
            roundName: t.roundName || null,
          })
        );
      } else if (i > 0 && studentActivityPrefix) {
        // same key format as the v2 seed, so rewritten rows never get a second copy
        activityOps.push(
          activityOp(userId, "placement_updated", `${studentActivityPrefix}-${job._id}-${t.status}`, t.at, {
            companyName: job.company,
            role: job.title,
            jobId: job._id,
            from: timeline[i - 1].status,
            to: t.status,
          })
        );
      }
    });
  }
  if (ops.length) await PlacementApplication.bulkWrite(ops);
  if (activityOps.length) await Activity.bulkWrite(activityOps);
}

// [company, target status, options]. Covers Saved, Applied, Shortlisted, Interview (round >= 1) and Rejected.
const DEMO_APPLICATION_PLAN = [
  ["Northwind Systems", "Interview", { round: 1, startDaysAgo: 14, notes: "Revise trees and graphs before the next technical round." }],
  ["Lanternstone Fintech", "Shortlisted", { startDaysAgo: 7, notes: "Applied through the campus portal." }],
  ["Bluepeak Analytics", "Applied", { startDaysAgo: 4, notes: "Brush up on SQL joins and window functions." }],
  ["Nimbusfield Cloud", "Saved", { startDaysAgo: 1, notes: "Finish the Linux basics path before applying." }],
  ["Harbor Bay Systems", "Rejected", { round: 0, startDaysAgo: 22, notes: "Work on spoken English for the communication test." }],
];

/**
 * v3: the demo student's job applications. Runs when the student has no job applications
 * (fresh seed) and also upgrades a v2 database, whose demo rows have no recruiter history:
 * rows for the planned jobs are rewritten in place, other existing rows are left alone.
 * Once any v3 history exists for the student this is a no-op.
 */
async function seedDemoApplications(now, student, jobs) {
  if (await hasV3History(student._id)) return false;
  const byCompany = new Map(jobs.filter(Boolean).map((j) => [j.company, j]));
  const plan = DEMO_APPLICATION_PLAN.filter(([company]) => byCompany.has(company)).map(([company, target, opts]) => ({ job: byCompany.get(company), target, ...opts }));
  await writeStories(now, student._id, plan, { studentActivityPrefix: "demo-job" });
  return true;
}

// Two statuses per sample student; every pair has at least one recruiter step
const SAMPLE_STATUS_PAIRS = [
  ["Shortlisted", "Applied"],
  ["Interview", "Rejected"],
  ["Selected", "Withdrawn"],
  ["Rejected", "Interview"],
  ["Applied", "Shortlisted"],
  ["Withdrawn", "Interview"],
  ["Interview", "Selected"],
];

/**
 * Sample students' applications spread across the pipeline so the admin view isn't empty.
 * Their existing job rows (v2 seeded them as "Applied") are reused first; more are added on
 * open jobs only if they have fewer than two. Skipped per student once v3 history exists.
 */
async function seedSampleApplications(now, samples, jobs) {
  const open = jobs.filter((j) => j && new Date(j.deadline) >= now);
  if (!open.length) return;
  const jobById = new Map(jobs.filter(Boolean).map((j) => [String(j._id), j]));
  const students = samples.filter((u) => u.role === "student");
  for (const [i, u] of students.entries()) {
    if (await hasV3History(u._id)) continue;
    const existing = await PlacementApplication.find({ user: u._id, job: { $type: "objectId" } }, "job").sort({ createdAt: 1, _id: 1 }).lean();
    const picked = [];
    for (const a of existing) {
      const j = jobById.get(String(a.job)) || (await Job.findById(a.job).lean());
      if (j && picked.length < 2) picked.push(j);
    }
    for (let k = 0; picked.length < 2 && k < open.length; k++) {
      const j = open[(i * 3 + k * 5) % open.length];
      if (!picked.some((p) => String(p._id) === String(j._id))) picked.push(j);
    }
    const pair = SAMPLE_STATUS_PAIRS[i % SAMPLE_STATUS_PAIRS.length];
    const plan = picked.map((job, k) => {
      const rounds = (job.rounds || []).length;
      const round = rounds ? (i + k) % Math.min(rounds, 2) : null;
      return { job, target: pair[k], round: ["Interview", "Rejected"].includes(pair[k]) ? round : null, startDaysAgo: 6 + ((i + k * 3) % 12) };
    });
    await writeStories(now, u._id, plan);
  }
}

async function seedDemoStudent(now, student, { dsa, interview, learning }) {
  const uid = student._id;
  const activityOps = [];

  await StudentProfile.bulkWrite([
    insertOnceOp(
      { user: uid },
      {
        user: uid,
        phone: "+91 98765 43210",
        college: "Madhav Institute of Technology & Science",
        degree: "B.Tech Computer Science",
        graduationYear: 2027,
        skills: ["JavaScript", "React", "Node.js", "MongoDB", "C++", "SQL"],
        careerInterests: ["Full-Stack Development", "Software Engineering"],
        linkedIn: "https://www.linkedin.com/in/demo-student",
        github: "https://github.com/demo-student",
        about: "Final-year CSE student preparing for placements. I enjoy building MERN projects and solving DSA problems.",
      },
      at(now, 30)
    ),
  ]);

  // DSA: first question of every topic solved, a few attempted, spread over 14 days
  const solved = dsa.map((list) => list[0]).filter(Boolean).slice(0, 12);
  const attempted = dsa.map((list) => list[1]).filter(Boolean).slice(0, 3);
  const dsaOps = [];
  solved.forEach((q, i) => {
    const when = at(now, (i * 5) % 14, 9 + (i % 9));
    dsaOps.push(insertOnceOp({ user: uid, question: q._id }, { user: uid, question: q._id, status: "Solved", completedAt: when }, when));
    activityOps.push(activityOp(uid, "dsa_solved", `demo-dsa-${q._id}`, when, { questionId: q._id, title: q.title, difficulty: q.difficulty }));
  });
  attempted.forEach((q, i) => {
    const when = at(now, i + 1, 18);
    dsaOps.push(insertOnceOp({ user: uid, question: q._id }, { user: uid, question: q._id, status: "Attempted", completedAt: null }, when));
  });
  await DSAProgress.bulkWrite(dsaOps);

  // Interview: first question of the first 10 categories completed
  const ivDone = interview.map((list) => list[0]).filter(Boolean).slice(0, 10);
  await InterviewProgress.bulkWrite(
    ivDone.map((q, i) => {
      const when = at(now, (i * 3 + 1) % 14, 14 + (i % 6));
      activityOps.push(activityOp(uid, "interview_completed", `demo-iv-${q._id}`, when, { questionId: q._id, question: q.question }));
      return insertOnceOp({ user: uid, question: q._id }, { user: uid, question: q._id, completed: true, completedAt: when }, when);
    })
  );

  // Learning: a few topics across JavaScript, React and Python
  const learnDone = [...(learning.javascript || []).slice(0, 3), ...(learning.react || []).slice(0, 2), ...(learning.python || []).slice(0, 1)];
  const pathLang = Object.fromEntries(learningData.paths.map((p) => [p.slug, p.language]));
  await LearningProgress.bulkWrite(
    learnDone.map((t, i) => {
      const when = at(now, (i * 2 + 2) % 14, 20);
      const slug = Object.keys(learning).find((s) => learning[s].some((x) => String(x._id) === String(t._id)));
      activityOps.push(activityOp(uid, "learning_completed", `demo-learn-${t._id}`, when, { topicId: t._id, title: t.title, language: pathLang[slug] }));
      return insertOnceOp({ user: uid, topic: t._id }, { user: uid, topic: t._id, completed: true, completedAt: when }, when);
    })
  );

  // Resume
  const resumeDoc = {
    user: uid,
    title: "Software Engineer Resume",
    template: "modern",
    personalInfo: {
      fullName: "Demo Student",
      email: "student@demo.dev",
      phone: "+91 98765 43210",
      address: "Gwalior, Madhya Pradesh",
      linkedIn: "https://www.linkedin.com/in/demo-student",
      github: "https://github.com/demo-student",
      portfolio: "",
    },
    summary: "Computer Science undergraduate with hands-on MERN stack experience and 100+ solved DSA problems, looking for a software engineering role.",
    education: [
      { degree: "B.Tech", institution: "Madhav Institute of Technology & Science", fieldOfStudy: "Computer Science", startYear: "2023", endYear: "2027", grade: "8.4 CGPA" },
    ],
    skills: ["JavaScript", "React", "Node.js", "Express", "MongoDB", "C++", "SQL"],
    projects: [
      {
        title: "Career Guidance Portal",
        description: "MERN platform with DSA tracking, interview prep, a resume builder and an admin analytics dashboard.",
        technologies: ["React", "Node.js", "Express", "MongoDB"],
        projectLink: "https://github.com/demo-student/career-portal",
      },
    ],
    experience: [],
    internships: [
      { company: "Sample Tech Pvt. Ltd.", position: "Web Development Intern", description: "Built reusable React components and REST endpoints.", startDate: "2026-05", endDate: "2026-07" },
    ],
    certifications: [],
    achievements: ["Top 10 in college hackathon 2025"],
    languages: ["English", "Hindi"],
  };
  resumeDoc.completion = resumeCompletion(resumeDoc);
  const resumeAt = at(now, 6, 16);
  await Resume.bulkWrite([insertOnceOp({ user: uid, title: resumeDoc.title }, resumeDoc, resumeAt)]);
  const resume = await Resume.findOne({ user: uid, title: resumeDoc.title }).lean();
  [6, 2].forEach((d, i) =>
    activityOps.push(activityOp(uid, "resume_saved", `demo-resume-${i}`, at(now, d, 16), { resumeId: resume._id, title: resume.title, completion: resume.completion }))
  );

  // Placement tracker: v2 is job-based (see seedDemoStudentV2). Legacy resource rows
  // created by earlier seeds are kept as they are.

  // Bookmarks
  const bm = [
    ["dsa", dsa[11]?.[2]],
    ["interview", interview[2]?.[2]],
    ["learning", learning.javascript?.[3]],
  ].filter(([, d]) => d);
  await Bookmark.bulkWrite(
    bm.map(([type, d], i) => insertOnceOp({ user: uid, resourceType: type, resourceId: d._id }, { user: uid, resourceType: type, resourceId: d._id }, at(now, i + 1, 11)))
  );

  activityOps.push(activityOp(uid, "register", "demo-register", at(now, 30, 9)));
  await Activity.bulkWrite(activityOps);
}

async function seedDemoUser(now, user, { learning, placement }) {
  const uid = user._id;
  await StudentProfile.bulkWrite([
    insertOnceOp(
      { user: uid },
      { user: uid, college: "", degree: "B.Com graduate", skills: ["Excel", "Communication"], careerInterests: ["Business Analysis", "Product Management"], about: "Exploring a switch into tech." },
      at(now, 30)
    ),
  ]);

  const bm = [
    ["placement", placement.find((r) => r.category === "roadmap")],
    ["placement", placement.find((r) => r.category === "aptitude")],
    ["learning", learning.sql?.[0]],
  ].filter(([, d]) => d);
  await Bookmark.bulkWrite(
    bm.map(([type, d], i) => insertOnceOp({ user: uid, resourceType: type, resourceId: d._id }, { user: uid, resourceType: type, resourceId: d._id }, at(now, i + 2, 15)))
  );

  const sqlTopics = (learning.sql || []).slice(0, 2);
  await LearningProgress.bulkWrite(
    sqlTopics.map((t, i) => insertOnceOp({ user: uid, topic: t._id }, { user: uid, topic: t._id, completed: true, completedAt: at(now, i + 3) }, at(now, i + 3)))
  );
  await Activity.bulkWrite([
    activityOp(uid, "register", "demo-user-register", at(now, 30, 9)),
    ...sqlTopics.map((t, i) => activityOp(uid, "learning_completed", `demo-user-learn-${t._id}`, at(now, i + 3), { topicId: t._id, title: t.title, language: "SQL" })),
  ]);
}

// Light activity for sample students so the admin analytics have data
async function seedSampleActivity(now, samples, { dsa, interview }) {
  const flatDsa = dsa.flat().filter(Boolean);
  const flatIv = interview.flat().filter(Boolean);
  const progressOps = [];
  const ivOps = [];
  const activityOps = [];

  samples.forEach((u, i) => {
    activityOps.push(activityOp(u._id, "register", `sample-register-${u.email}`, u.createdAt));
    if (u.role !== "student") return;
    for (let k = 0; k < 1 + (i % 4); k++) {
      const q = flatDsa[(i * 5 + k * 3) % flatDsa.length];
      const when = at(now, (i * 3 + k * 7) % 28, 11 + k);
      progressOps.push(insertOnceOp({ user: u._id, question: q._id }, { user: u._id, question: q._id, status: "Solved", completedAt: when }, when));
      activityOps.push(activityOp(u._id, "dsa_solved", `sample-dsa-${u.email}-${q._id}`, when, { questionId: q._id, title: q.title, difficulty: q.difficulty }));
    }
    const iq = flatIv[(i * 7) % flatIv.length];
    const ivWhen = at(now, (i * 2 + 1) % 25, 17);
    ivOps.push(insertOnceOp({ user: u._id, question: iq._id }, { user: u._id, question: iq._id, completed: true, completedAt: ivWhen }, ivWhen));
    activityOps.push(activityOp(u._id, "interview_completed", `sample-iv-${u.email}-${iq._id}`, ivWhen, { questionId: iq._id, question: iq.question }));
  });

  if (progressOps.length) await DSAProgress.bulkWrite(progressOps);
  if (ivOps.length) await InterviewProgress.bulkWrite(ivOps);
  if (activityOps.length) await Activity.bulkWrite(activityOps);
}

const ALL_MODELS = [
  User,
  StudentProfile,
  DSATopic,
  DSAQuestion,
  DSAProgress,
  InterviewCategory,
  InterviewQuestion,
  InterviewProgress,
  LearningPath,
  LearningTopic,
  LearningProgress,
  PlacementResource,
  PlacementApplication,
  Bookmark,
  Activity,
  Resume,
  Job,
  PracticeSet,
  PracticeAttempt,
  CodeDraft,
];

async function seed({ now = new Date(), log = () => {} } = {}) {
  // 1) Bring a database written by the old schema in line (no deletes).
  //    Together with createIndexes() below this is a syncIndexes() that never drops data;
  //    it replaces the v1 non-partial {user, resource} tracker index with the v2 partial ones.
  await dropLegacyApplicationIndex(log);
  await dropStaleIndexes(ALL_MODELS, log);
  await migrateFields(log);

  // 2) Make sure the schema's (unique) indexes exist before upserting
  for (const M of ALL_MODELS) {
    try {
      await M.createIndexes();
    } catch (err) {
      log(`WARNING: index build failed for ${M.modelName}: ${err.message}`);
    }
  }

  const { demo, samples } = await seedUsers(now);
  log(`Users: ${DEMO_ACCOUNTS.length} demo + ${samples.length} sample`);
  const dsa = await seedDSA();
  log(`DSA: ${dsaData.topics.length} topics, ${dsa.flat().length} questions`);
  const interview = await seedInterview();
  log(`Interview: ${interviewData.categories.length} categories, ${interview.flat().length} questions`);
  await migrateRefs(
    {
      topicBySlug: new Map((await DSATopic.find().lean()).map((t) => [t.slug, t])),
      categoryBySlug: new Map((await InterviewCategory.find().lean()).map((c) => [c.slug, c])),
    },
    log
  );
  const learning = await seedLearning();
  log(`Learning: ${learningData.paths.length} paths, ${Object.values(learning).flat().length} topics`);
  const placement = await seedPlacement();
  log(`Placement: ${placement.length} sample resources`);
  const jobs = await seedJobs(now);
  log(`Jobs: ${jobs.length} sample jobs (${jobs.filter((j) => new Date(j.deadline) >= now).length} open)`);
  const practice = await seedPractice();
  log(`Practice: ${practice.length} sets, ${practice.reduce((n, s) => n + s.questions.length, 0)} questions`);

  const content = { dsa, interview, learning, placement, jobs, practice };
  await seedDemoStudent(now, demo.student, content);
  await seedDemoStudentV2(now, demo.student, content);
  if (await seedDemoApplications(now, demo.student, jobs)) log("Demo student job applications seeded (v3 workflow)");
  await seedSampleApplications(now, samples, jobs);
  await seedDemoUser(now, demo.user, content);
  await seedSampleActivity(now, samples, content);
  log("Demo progress and activity seeded");

  return {
    users: DEMO_ACCOUNTS.length + samples.length,
    dsaTopics: dsaData.topics.length,
    dsaQuestions: dsa.flat().length,
    interviewCategories: interviewData.categories.length,
    interviewQuestions: interview.flat().length,
    learningPaths: learningData.paths.length,
    learningTopics: Object.values(learning).flat().length,
    placementResources: placement.length,
    jobs: jobs.length,
    practiceSets: practice.length,
  };
}

module.exports = { seed, DEMO_ACCOUNTS, DEMO_PASSWORD, applicationStory };

/* istanbul ignore next */
if (require.main === module) {
  require("node:dns").setServers(["8.8.8.8", "8.8.4.4"]); // same SRV workaround as server.js
  require("dotenv").config();
  const mongoose = require("mongoose");

  (async () => {
    try {
      if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
      await mongoose.connect(process.env.MONGO_URI);
      const summary = await seed({ log: (m) => console.log(`  - ${m}`) });
      console.log("Seed complete:", summary);
      console.log(`Demo logins (password ${DEMO_PASSWORD}): ${DEMO_ACCOUNTS.map((a) => a.email).join(", ")}`);
      process.exitCode = 0;
    } catch (err) {
      console.error("Seed failed:", err.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  })();
}
