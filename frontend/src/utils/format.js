import { API_ORIGIN } from "../services/api";

export const assetUrl = (path) => {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};

export const formatDate = (iso, opts = { day: "numeric", month: "short", year: "numeric" }) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", opts);
};

export const formatDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-06" → "Jun 26" */
export const formatMonth = (ym) => {
  if (!ym || typeof ym !== "string") return "";
  const [y, m] = ym.split("-");
  const idx = Number(m) - 1;
  if (!MONTHS[idx]) return ym;
  return `${MONTHS[idx]} ${String(y).slice(-2)}`;
};

/** "2026-11-30" → "30 Nov" */
export const formatShortDay = (ymd) => {
  if (!ymd || typeof ymd !== "string") return "";
  const [, m, d] = ymd.split("-");
  const idx = Number(m) - 1;
  if (!MONTHS[idx]) return ymd;
  return `${Number(d)} ${MONTHS[idx]}`;
};

export const percent = (part, total) => {
  const p = Number(part) || 0;
  const t = Number(total) || 0;
  if (t <= 0) return 0;
  return Math.round((p / t) * 100);
};

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "?";

export const ACTIVITY_LABELS = {
  register: "Joined the portal",
  login: "Signed in",
  dsa_solved: "Solved a DSA question",
  interview_completed: "Completed an interview question",
  learning_completed: "Completed a learning topic",
  resume_saved: "Saved a resume",
  placement_updated: "Updated the application tracker",
  practice_completed: "Completed a practice test",
  application_updated: "Application update",
};

export const activityLabel = (a) => {
  const base = ACTIVITY_LABELS[a?.activityType] || "Activity";
  const meta = a?.meta;
  if (a?.activityType === "application_updated" && meta && typeof meta === "object") {
    const where = [meta.company, meta.title].filter(Boolean).join(" · ");
    const what = [meta.status, meta.roundName].filter(Boolean).join(" — ");
    return `${base}: ${[where, what].filter(Boolean).join(" → ") || "status changed"}`;
  }
  const detail =
    meta && typeof meta === "object"
      ? (meta.title && meta.score != null && meta.total != null ? `${meta.title} (${meta.score}/${meta.total})` : "") ||
        meta.title || meta.question || meta.topic || meta.name || meta.companyName || meta.status || ""
      : typeof meta === "string"
        ? meta
        : "";
  return detail ? `${base}: ${detail}` : base;
};

export const PLACEMENT_CATEGORIES = [
  { value: "aptitude", label: "Quantitative Aptitude" },
  { value: "reasoning", label: "Logical Reasoning" },
  { value: "verbal", label: "Verbal Ability" },
  { value: "technical", label: "Technical Preparation" },
  { value: "hr", label: "HR Preparation" },
  { value: "company", label: "Company-wise Preparation" },
  { value: "experience", label: "Interview Experiences" },
  { value: "roadmap", label: "Placement Roadmap" },
];

export const placementCategoryLabel = (v) =>
  PLACEMENT_CATEGORIES.find((c) => c.value === v)?.label || v || "General";

export const APPLICATION_STATUSES = ["Saved", "Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];
export const DIFFICULTIES = ["Easy", "Medium", "Hard"];
export const DSA_STATUSES = ["Not Started", "Attempted", "Solved"];
export const ROLES = ["student", "user", "admin"];
export const ROLE_LABELS = { student: "Student", user: "General User", admin: "Admin" };

export const JOB_TYPES = ["Full-time", "Internship", "Internship + PPO"];
export const WORK_MODES = ["On-site", "Remote", "Hybrid"];
export const JOB_SORTS = [
  { value: "deadline", label: "Closing soonest" },
  { value: "newest", label: "Newest first" },
  { value: "ctc", label: "Highest CTC" },
];

export const PRACTICE_CATEGORIES = [
  { value: "aptitude", label: "Quantitative Aptitude", short: "Aptitude" },
  { value: "reasoning", label: "Logical Reasoning", short: "Reasoning" },
  { value: "verbal", label: "Verbal Ability", short: "Verbal" },
  { value: "technical", label: "Technical", short: "Technical" },
];
export const practiceCategoryLabel = (v, short = false) => {
  const c = PRACTICE_CATEGORIES.find((x) => x.value === v);
  return c ? (short ? c.short : c.label) : v || "General";
};

/** Application → display { title, company, isJob } for job-based and legacy resource rows. */
export const applicationSubject = (app) => {
  if (app?.job) return { title: app.job.title || "Untitled role", company: app.job.company || "Unknown company", isJob: true, job: app.job };
  if (app?.resource) return { title: app.resource.role || "Opportunity", company: app.resource.companyName || "Unknown company", isJob: false, resource: app.resource };
  return { title: "Removed opportunity", company: "No longer available", isJob: false };
};

export const pluralize = (n, word, plural = `${word}s`) => `${n} ${Number(n) === 1 ? word : plural}`;
