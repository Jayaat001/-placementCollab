const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../src/app");
const User = require("../src/models/User");
const DSATopic = require("../src/models/DSATopic");
const DSAQuestion = require("../src/models/DSAQuestion");
const InterviewCategory = require("../src/models/InterviewCategory");
const InterviewQuestion = require("../src/models/InterviewQuestion");
const LearningPath = require("../src/models/LearningPath");
const LearningTopic = require("../src/models/LearningTopic");
const PlacementResource = require("../src/models/PlacementResource");
const Job = require("../src/models/Job");
const PracticeSet = require("../src/models/PracticeSet");

const api = () => request(app);

let seq = 0;
const uniq = () => `${Date.now()}-${++seq}-${Math.random().toString(36).slice(2, 7)}`;

// Create a user directly in the DB (bypasses the register role whitelist, e.g. for admins)
const createUser = async ({ role = "student", email, password = "Demo@123", name = "Test User", isActive = true } = {}) => {
  const user = await User.create({
    name,
    email: email || `${role}-${uniq()}@test.dev`,
    password: await bcrypt.hash(password, 4),
    role,
    isActive,
  });
  return { user, password };
};

const loginAs = async (role = "student", opts = {}) => {
  const { user, password } = await createUser({ role, ...opts });
  const res = await api().post("/api/auth/login").send({ email: user.email, password });
  const token = res.body.data.token;
  return { user, token, auth: { Authorization: `Bearer ${token}` } };
};

/* ---------- content fixtures ---------- */

const makeTopic = (over = {}) => {
  const id = uniq();
  return DSATopic.create({ topicName: `Topic ${id}`, slug: `topic-${id}`, order: 1, ...over });
};

const makeDSAQuestion = async (over = {}) => {
  const topic = over.topic || (await makeTopic())._id;
  return DSAQuestion.create({ title: `Question ${uniq()}`, description: "desc", difficulty: "Easy", solution: "sol", ...over, topic });
};

const makeCategory = (over = {}) => {
  const id = uniq();
  return InterviewCategory.create({ categoryName: `Category ${id}`, slug: `category-${id}`, ...over });
};

const makeInterviewQuestion = async (over = {}) => {
  const category = over.category || (await makeCategory())._id;
  return InterviewQuestion.create({ question: `What is ${uniq()}?`, answer: "An answer", difficulty: "Easy", ...over, category });
};

const makePath = (over = {}) => {
  const id = uniq();
  return LearningPath.create({ language: `Lang ${id}`, slug: `lang-${id}`, overview: "o", roadmap: ["a"], ...over });
};

const makeLearningTopic = async (over = {}) => {
  const path = over.path || (await makePath())._id;
  return LearningTopic.create({ title: `Lesson ${uniq()}`, notes: "n", exercises: ["e"], order: 1, ...over, path });
};

const makeResource = (over = {}) =>
  PlacementResource.create({ companyName: `Company ${uniq()}`, role: "SDE", description: "d", category: "company", ...over });

const DAY = 24 * 60 * 60 * 1000;

// deadlineInDays < 0 makes a closed job
const makeJob = ({ deadlineInDays = 10, ...over } = {}) =>
  Job.create({
    company: `Company ${uniq()}`,
    title: "Software Engineer",
    type: "Full-time",
    location: "Bengaluru",
    workMode: "On-site",
    ctc: "₹6 LPA",
    ctcLpa: 6,
    openings: 3,
    eligibility: { branches: ["CSE"], minCgpa: 7, batches: [2026] },
    skills: ["JavaScript"],
    description: "d",
    responsibilities: ["r"],
    rounds: ["Online test", "HR interview"],
    deadline: new Date(Date.now() + deadlineInDays * DAY),
    ...over,
  });

// Questions with known answers: answerIndex = i % options.length
const practiceQuestions = (n = 4) =>
  Array.from({ length: n }, (_, i) => ({
    question: `Question ${i + 1}?`,
    options: ["A", "B", "C", "D"],
    answerIndex: i % 4,
    explanation: `Because ${i + 1}`,
  }));

const makePracticeSet = (over = {}) => {
  const id = uniq();
  return PracticeSet.create({ title: `Set ${id}`, slug: `set-${id}`, category: "aptitude", difficulty: "Easy", durationMinutes: 10, questions: practiceQuestions(), ...over });
};

const validResume = (over = {}) => ({
  title: "My Resume",
  template: "modern",
  personalInfo: { fullName: "Asha Rao", email: "asha@test.dev", phone: "9876543210" },
  summary: "Summary",
  education: [{ degree: "B.Tech", institution: "MITS" }],
  skills: ["JS", "React", "Node"],
  projects: [{ title: "Portal", technologies: ["React"] }],
  internships: [{ company: "Acme", position: "Intern" }],
  ...over,
});

module.exports = {
  api,
  createUser,
  loginAs,
  uniq,
  makeTopic,
  makeDSAQuestion,
  makeCategory,
  makeInterviewQuestion,
  makePath,
  makeLearningTopic,
  makeResource,
  makeJob,
  makePracticeSet,
  practiceQuestions,
  validResume,
};
