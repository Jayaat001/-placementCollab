import { isEmail } from "../../utils/validation";

export const TEMPLATES = [
  { value: "classic", label: "Classic", description: "Centred serif headings, timeless layout" },
  { value: "modern", label: "Modern", description: "Bold accent header with a skills sidebar" },
  { value: "professional", label: "Professional", description: "Navy rules and compact sections" },
];

export const EMPTY_ENTRIES = {
  education: { degree: "", institution: "", fieldOfStudy: "", startYear: "", endYear: "", grade: "" },
  projects: { title: "", description: "", technologies: [], projectLink: "" },
  experience: { company: "", position: "", description: "", startDate: "", endDate: "" },
  internships: { company: "", position: "", description: "", startDate: "", endDate: "" },
  certifications: { name: "", organization: "", issueDate: "", credentialLink: "" },
};

export const emptyResume = () => ({
  title: "My resume",
  template: "classic",
  personalInfo: { fullName: "", email: "", phone: "", address: "", linkedIn: "", github: "", portfolio: "" },
  summary: "",
  education: [],
  skills: [],
  projects: [],
  experience: [],
  internships: [],
  certifications: [],
  achievements: [],
  languages: [],
});

const str = (v) => (v == null ? "" : String(v));
const arr = (v) => (Array.isArray(v) ? v : []);

/** Coerce any server/draft object into the editable shape. */
export const toEditable = (r = {}) => {
  const base = emptyResume();
  const pick = (obj, template) => Object.fromEntries(Object.keys(template).map((k) => [k, Array.isArray(template[k]) ? arr(obj?.[k]).map(str) : str(obj?.[k])]));
  return {
    title: str(r.title) || base.title,
    template: TEMPLATES.some((t) => t.value === r.template) ? r.template : base.template,
    personalInfo: pick(r.personalInfo, base.personalInfo),
    summary: str(r.summary),
    education: arr(r.education).map((e) => pick(e, EMPTY_ENTRIES.education)),
    skills: arr(r.skills).map(str),
    projects: arr(r.projects).map((e) => pick(e, EMPTY_ENTRIES.projects)),
    experience: arr(r.experience).map((e) => pick(e, EMPTY_ENTRIES.experience)),
    internships: arr(r.internships).map((e) => pick(e, EMPTY_ENTRIES.internships)),
    certifications: arr(r.certifications).map((e) => pick(e, EMPTY_ENTRIES.certifications)),
    achievements: arr(r.achievements).map(str),
    languages: arr(r.languages).map(str),
  };
};

const trimObj = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map((s) => s.trim()).filter(Boolean) : str(v).trim()]));
const nonEmpty = (o) => Object.values(o).some((v) => (Array.isArray(v) ? v.length > 0 : v !== ""));

/** Build the ResumeInput payload: trimmed, with blank repeatable entries dropped. */
export const toPayload = (r) => ({
  title: r.title.trim() || "My resume",
  template: r.template,
  personalInfo: trimObj(r.personalInfo),
  summary: r.summary.trim(),
  education: r.education.map(trimObj).filter(nonEmpty),
  skills: r.skills.map((s) => s.trim()).filter(Boolean),
  projects: r.projects.map(trimObj).filter(nonEmpty),
  experience: r.experience.map(trimObj).filter(nonEmpty),
  internships: r.internships.map(trimObj).filter(nonEmpty),
  certifications: r.certifications.map(trimObj).filter(nonEmpty),
  achievements: r.achievements.map((s) => s.trim()).filter(Boolean),
  languages: r.languages.map((s) => s.trim()).filter(Boolean),
});

export const validateResume = (r) => {
  const errors = {};
  if (!r.personalInfo.fullName.trim()) errors["personalInfo.fullName"] = "Full name is required";
  if (!r.personalInfo.email.trim()) errors["personalInfo.email"] = "Email is required";
  else if (!isEmail(r.personalInfo.email)) errors["personalInfo.email"] = "Enter a valid email address";
  return errors;
};

/** Same 8 checks as the server, for a live completion meter. */
export const computeCompletion = (r) => {
  const checks = [
    !!r.personalInfo.fullName.trim(),
    !!r.personalInfo.email.trim(),
    !!r.personalInfo.phone.trim(),
    !!r.summary.trim(),
    r.education.length >= 1,
    r.skills.filter((s) => s.trim()).length >= 3,
    r.projects.length >= 1,
    r.experience.length + r.internships.length + r.certifications.length >= 1,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};
