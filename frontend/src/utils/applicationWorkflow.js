// Action-driven application workflow (API contract v3). Pure helpers shared by the student
// tracker, the job detail page and the admin "Update status" drawer.

export const STATUSES = ["Saved", "Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];

/** Statuses that are final for the student (no student action changes them). */
export const FINAL_STATUSES = ["Selected", "Rejected", "Withdrawn"];

/** Read-only pipeline columns on the student board. "Closed" groups Rejected + Withdrawn. */
export const PIPELINE_COLUMNS = [
  { key: "Saved", label: "Saved", statuses: ["Saved"], hint: "Not applied yet" },
  { key: "Applied", label: "Applied", statuses: ["Applied"], hint: "Waiting for the recruiter" },
  { key: "Shortlisted", label: "Shortlisted", statuses: ["Shortlisted"], hint: "Prepare for round 1" },
  { key: "Interview", label: "Interview", statuses: ["Interview"], hint: "In the selection rounds" },
  { key: "Selected", label: "Offer", statuses: ["Selected"], hint: "Selected — congratulations" },
  { key: "Closed", label: "Closed", statuses: ["Rejected", "Withdrawn"], hint: "Not selected or withdrawn" },
];

export const isJobOpen = (job, now = Date.now()) => {
  if (!job) return false;
  if (job.status === "closed") return false;
  if (!job.deadline) return job.status === "open";
  const t = new Date(job.deadline).getTime();
  return Number.isNaN(t) ? job.status !== "closed" : t >= now;
};

/** Which student actions are available for an application row. Legacy resource rows keep free-form editing. */
export const studentActions = (app, now = Date.now()) => {
  const status = app?.applicationStatus;
  const job = app?.job || null;
  const open = isJobOpen(job, now);
  return {
    canApply: status === "Saved" && !!job,
    applyDisabledReason: status === "Saved" && job && !open ? "Applications for this drive are closed" : "",
    canWithdraw: ["Applied", "Shortlisted", "Interview"].includes(status),
    canRemove: status === "Saved" || status === "Withdrawn" || (!job && !!app?.resource),
  };
};

const safeRounds = (rounds) => (Array.isArray(rounds) ? rounds.filter((r) => typeof r === "string" && r.trim()) : []);

/** Round name for a 0-based index, or "" when unknown. */
export const roundName = (rounds, index) => {
  const r = safeRounds(rounds);
  return Number.isInteger(index) && index >= 0 && index < r.length ? r[index] : "";
};

/** The status the application held before it was Rejected (from the timeline); null when unknown. */
const knownStatusBeforeRejection = (app) => {
  const tl = Array.isArray(app?.timeline) ? app.timeline : [];
  let i = tl.length - 1;
  while (i >= 0 && tl[i]?.status === "Rejected") i -= 1;
  const s = i >= 0 ? tl[i]?.status : null;
  return ["Applied", "Shortlisted", "Interview"].includes(s) ? s : null;
};
const statusBeforeRejection = (app) => knownStatusBeforeRejection(app) || (Number.isInteger(app?.currentRound) ? "Interview" : "Applied");

const LABELS = {
  Applied: "Move back to Applied",
  Shortlisted: "Shortlist",
  Interview: "Schedule interview round",
  Selected: "Select (offer)",
  Rejected: "Reject",
};

/**
 * Valid recruiter (admin) transitions from an application's current status — mirrors the contract table:
 *   Applied → Shortlisted | Rejected
 *   Shortlisted → Interview(round) | Rejected
 *   Interview → Interview(next round) | Selected | Rejected
 *   plus moving back one step to fix mistakes — never to Saved/Withdrawn, never from Saved/Withdrawn.
 *
 * → [{ status, label, correction: boolean, rounds: number[] | null }]
 *   `rounds` lists the allowed round indices when status is "Interview" (a round is then required).
 */
export const recruiterTransitions = (app, jobArg) => {
  const status = app?.applicationStatus;
  const job = jobArg || app?.job || {};
  const rounds = safeRounds(job.rounds);
  const n = rounds.length;
  const cur = Number.isInteger(app?.currentRound) ? app.currentRound : null;
  const all = rounds.map((_, i) => i);
  const out = [];
  const add = (s, { correction = false, roundList = null } = {}) => {
    if (s === "Interview" && (!roundList || roundList.length === 0)) return; // no valid round → not offered
    const existing = out.find((o) => o.status === s);
    if (existing) {
      if (roundList) existing.rounds = Array.from(new Set([...(existing.rounds || []), ...roundList])).sort((a, b) => a - b);
      return;
    }
    out.push({ status: s, label: correction ? `Move back to ${s}` : LABELS[s] || s, correction, rounds: s === "Interview" ? roundList : null });
  };

  switch (status) {
    case "Applied":
      add("Shortlisted");
      add("Rejected");
      break;
    case "Shortlisted":
      add("Interview", { roundList: all });
      add("Rejected");
      add("Applied", { correction: true });
      break;
    case "Interview": {
      const at = cur ?? 0;
      const next = all.filter((i) => i > at);
      if (next.length) add("Interview", { roundList: next });
      add("Selected");
      add("Rejected");
      if (at > 0) add("Interview", { correction: true, roundList: [at - 1] });
      else add("Shortlisted", { correction: true });
      break;
    }
    case "Selected":
      add("Interview", { correction: true, roundList: n ? [cur != null && cur < n ? cur : n - 1] : [] });
      break;
    case "Rejected": {
      // Back to the status it was rejected from; if that's unknown, any of Applied/Shortlisted/Interview
      const prev = knownStatusBeforeRejection(app);
      const interviewRounds = n ? (cur != null && cur < n ? [cur] : all) : [];
      if (prev === "Interview") add("Interview", { correction: true, roundList: interviewRounds });
      else if (prev) add(prev, { correction: true });
      else {
        add("Applied", { correction: true });
        add("Shortlisted", { correction: true });
        add("Interview", { correction: true, roundList: interviewRounds });
      }
      break;
    }
    default:
      // Saved (private shortlist) and Withdrawn can't be changed by the recruiter
      break;
  }
  return out;
};

/** Build and validate the PATCH /admin/applications/:id body. → { body, errors } */
export const buildRecruiterUpdate = (app, { status, round, message }, jobArg) => {
  const errors = {};
  const options = recruiterTransitions(app, jobArg);
  const opt = options.find((o) => o.status === status);
  if (!opt) errors.status = "Choose a valid next status";
  const body = { applicationStatus: status };
  const roundNum = round === "" || round == null ? null : Number(round);
  if (status === "Interview") {
    if (roundNum == null || Number.isNaN(roundNum)) errors.round = "Choose the interview round";
    else if (opt && !opt.rounds.includes(roundNum)) errors.round = "Choose a valid round";
    else body.round = roundNum;
  } else if (status === "Rejected" && app?.applicationStatus === "Interview" && Number.isInteger(app?.currentRound)) {
    body.round = app.currentRound; // record where the candidate stopped
  }
  const msg = typeof message === "string" ? message.trim() : "";
  if (msg.length > 500) errors.message = "Keep the message under 500 characters";
  else if (msg) body.message = msg;
  return { body, errors };
};

/** "You" / "Recruiter" for a timeline entry (falls back to the contract's migration rule). */
export const timelineActor = (entry) => {
  if (entry?.by === "recruiter") return "recruiter";
  if (entry?.by === "student") return "student";
  return ["Saved", "Applied", "Withdrawn"].includes(entry?.status) ? "student" : "recruiter";
};

const reachedIndex = (status, cur) => {
  switch (status) {
    case "Applied":
      return 0;
    case "Shortlisted":
      return 1;
    case "Interview":
      return 2 + (cur ?? 0);
    default:
      return -1;
  }
};

/**
 * Selection progress steps: Applied → Shortlisted → each round → Offer.
 * → { steps: [{ key, label, sublabel, state }], tone }
 *   state: "complete" | "current" | "upcoming" | "stopped" | "muted"
 */
export const selectionSteps = (app, jobArg) => {
  const job = jobArg || app?.job || {};
  const rounds = safeRounds(job.rounds);
  const status = app?.applicationStatus || null;
  const cur = Number.isInteger(app?.currentRound) ? Math.min(Math.max(app.currentRound, 0), Math.max(rounds.length - 1, 0)) : null;
  const base = [
    { key: "applied", label: "Applied", sublabel: "Application sent" },
    { key: "shortlisted", label: "Shortlisted", sublabel: "Recruiter review" },
    ...rounds.map((r, i) => ({ key: `round-${i}`, label: r, sublabel: `Round ${i + 1} of ${rounds.length}` })),
    { key: "offer", label: "Offer", sublabel: "Final decision" },
  ];
  const last = base.length - 1;
  let at;
  let mode = "active";
  if (status === "Selected") {
    at = last;
    mode = "selected";
  } else if (status === "Rejected") {
    const prev = cur != null ? "Interview" : statusBeforeRejection(app);
    at = prev === "Interview" ? 2 + (cur ?? 0) : reachedIndex(prev, cur);
    if (at < 0) at = 0;
    mode = "rejected";
  } else if (status === "Withdrawn") {
    at = -1;
    mode = "withdrawn";
  } else {
    at = reachedIndex(status, cur);
  }
  const steps = base.map((s, i) => {
    let state;
    if (mode === "withdrawn") state = "muted";
    else if (mode === "selected") state = i === last ? "current" : "complete";
    else if (mode === "rejected") state = i < at ? "complete" : i === at ? "stopped" : "muted";
    else state = i < at ? "complete" : i === at ? "current" : "upcoming";
    return { ...s, state };
  });
  return { steps, tone: mode };
};
