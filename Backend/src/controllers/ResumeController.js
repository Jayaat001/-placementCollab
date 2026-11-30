const Resume = require("../models/Resume");
const { ok, fail } = require("../utils/response");
const { idOr404 } = require("../utils/helpers");
const { isValidEmail } = require("../utils/validators");
const { resumeCompletion } = require("../utils/resume");
const { logActivity } = require("../utils/activity");

const SECTIONS = [
  "title",
  "template",
  "personalInfo",
  "summary",
  "education",
  "skills",
  "projects",
  "experience",
  "internships",
  "certifications",
  "achievements",
  "languages",
];
const PERSONAL_FIELDS = ["fullName", "email", "phone", "address", "linkedIn", "github", "portfolio"];

// Copies only the sections present in the body onto the document (full replace per section)
const applySections = (doc, body) => {
  for (const key of SECTIONS) {
    if (body[key] === undefined) continue;
    if (key === "personalInfo") {
      const src = body.personalInfo && typeof body.personalInfo === "object" ? body.personalInfo : {};
      const info = {};
      for (const f of PERSONAL_FIELDS) info[f] = src[f] == null ? "" : String(src[f]).trim();
      doc.set("personalInfo", info);
    } else {
      doc.set(key, body[key]);
    }
  }
};

const validate = (doc) => {
  const errors = {};
  const { fullName, email } = doc.personalInfo || {};
  if (!fullName || !fullName.trim()) errors["personalInfo.fullName"] = "Full name is required";
  if (!email || !email.trim()) errors["personalInfo.email"] = "Email is required";
  else if (!isValidEmail(email.trim())) errors["personalInfo.email"] = "Enter a valid email address";
  return errors;
};

const saveResume = async (doc, res, status, message) => {
  const errors = validate(doc);
  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);
  doc.completion = resumeCompletion(doc.toObject());
  await doc.save();
  await logActivity(doc.user, "resume_saved", { resumeId: doc._id, title: doc.title, completion: doc.completion });
  return ok(res, doc.toObject(), { status, message });
};

const findOwned = (req) => Resume.findOne({ _id: idOr404(req.params.id, "Resume"), user: req.user._id });

// GET /api/resumes
exports.listResumes = async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({ updatedAt: -1 }).lean();
  return ok(res, resumes);
};

// POST /api/resumes
exports.createResume = async (req, res) => {
  const doc = new Resume({ user: req.user._id });
  applySections(doc, req.body || {});
  return saveResume(doc, res, 201, "Resume created");
};

// GET /api/resumes/:id
exports.getResume = async (req, res) => {
  const resume = await findOwned(req).lean();
  if (!resume) return fail(res, 404, "Resume not found");
  return ok(res, resume);
};

// PUT /api/resumes/:id
exports.updateResume = async (req, res) => {
  const doc = await findOwned(req);
  if (!doc) return fail(res, 404, "Resume not found");
  applySections(doc, req.body || {});
  return saveResume(doc, res, 200, "Resume saved");
};

// DELETE /api/resumes/:id
exports.deleteResume = async (req, res) => {
  const deleted = await Resume.findOneAndDelete({ _id: idOr404(req.params.id, "Resume"), user: req.user._id });
  if (!deleted) return fail(res, 404, "Resume not found");
  return ok(res, null, { message: "Resume deleted" });
};
