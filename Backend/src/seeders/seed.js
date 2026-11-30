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
const { resumeCompletion } = require("../utils/resume");
const { DAY_MS, startOfUTCDay } = require("../utils/dates");
const { dropStaleIndexes, migrateFields, migrateRefs } = require("./migrateLegacy");

const dsaData = require("./data/dsa");
const interviewData = require("./data/interview");
const learningData = require("./data/learning");
const placementData = require("./data/placement");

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

async function seedDemoStudent(now, student, { dsa, interview, learning, placement }) {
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

  // Placement tracker
  const tracked = [
    [placement.find((r) => r.category === "company" && r.companyName === "Tata Consultancy Services"), "Interview", "Cleared NQT, technical round scheduled."],
    [placement.find((r) => r.category === "company" && r.companyName === "Infosys"), "Applied", "Applied through campus portal."],
    [placement.find((r) => r.category === "company" && r.companyName === "Accenture"), "Saved", ""],
  ].filter(([r]) => r);
  await PlacementApplication.bulkWrite(
    tracked.map(([r, status, notes], i) => {
      const when = at(now, 10 - i * 3, 12);
      if (status !== "Saved") {
        activityOps.push(activityOp(uid, "placement_updated", `demo-placement-${r._id}`, at(now, 8 - i * 3, 12), { companyName: r.companyName, role: r.role, to: status }));
      }
      return insertOnceOp({ user: uid, resource: r._id }, { user: uid, resource: r._id, applicationStatus: status, notes }, when);
    })
  );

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
];

async function seed({ now = new Date(), log = () => {} } = {}) {
  // 1) Bring a database written by the old schema in line (no deletes)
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

  const content = { dsa, interview, learning, placement };
  await seedDemoStudent(now, demo.student, content);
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
  };
}

module.exports = { seed, DEMO_ACCOUNTS, DEMO_PASSWORD };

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
