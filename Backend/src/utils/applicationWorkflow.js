/**
 * v3 application workflow for JOB applications (pure functions, no DB access).
 *
 *   Student actions                       Recruiter (admin) transitions
 *     save     -> Saved   (create only)     Applied     -> Shortlisted | Rejected
 *     apply    -> Applied (create, or        Shortlisted -> Interview(round) | Rejected
 *                 from Saved; job open)      Interview   -> Interview(later round) | Selected | Rejected
 *     withdraw -> Withdrawn (from Applied,   plus "one step back" corrections:
 *                 Shortlisted, Interview)      Shortlisted -> Applied, Interview -> Shortlisted,
 *     remove   -> only Saved | Withdrawn       Interview(r) -> Interview(r-1), Selected -> Interview,
 *                                              Rejected -> the status it was rejected from
 *                                            never to/from Saved or Withdrawn.
 *
 * Every function returns `{ ok: true, ... }` or `{ ok: false, error, field? }`.
 * Legacy `resource` rows do NOT use this module (they keep v2 free-form editing).
 */

const STATUSES = ["Saved", "Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];
const STUDENT_ACTIONS = ["save", "apply", "withdraw"];
const CREATE_ACTIONS = ["save", "apply"];
const UPDATE_ACTIONS = ["apply", "withdraw"];
const RECRUITER_TARGETS = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"];
const FINAL_FOR_STUDENT = ["Selected", "Rejected", "Withdrawn"];
const REMOVABLE = ["Saved", "Withdrawn"];
const WITHDRAWABLE = ["Applied", "Shortlisted", "Interview"];
const STUDENT_STATUSES = ["Saved", "Applied", "Withdrawn"]; // statuses a student can cause

const MSG = {
  closed: "Applications for this drive are closed",
  recruiterOnly: "This status is updated by the recruiter",
  removeFirst: "Withdraw the application before removing it",
};

const ACTION_RESULT = { save: "Saved", apply: "Applied", withdraw: "Withdrawn" };

const okResult = (extra) => ({ ok: true, ...extra });
const err = (error, field) => ({ ok: false, error, ...(field ? { field } : {}) });

// Who normally causes a status (used to backfill `by` on old timeline entries)
const defaultBy = (status) => (STUDENT_STATUSES.includes(status) ? "student" : "recruiter");

/* ----------------------------------------------------------------- student */

// POST: the initial status of a new job application
const studentCreate = (action = "save", { jobOpen = true } = {}) => {
  if (!CREATE_ACTIONS.includes(action)) return err(`Action must be one of: ${CREATE_ACTIONS.join(", ")}`, "action");
  if (!jobOpen) return err(MSG.closed);
  return okResult({ status: ACTION_RESULT[action] });
};

// PATCH with an action on an existing job application
const studentAction = (current, action, { jobOpen = true } = {}) => {
  if (!UPDATE_ACTIONS.includes(action)) return err(`Action must be one of: ${UPDATE_ACTIONS.join(", ")}`, "action");
  if (FINAL_FOR_STUDENT.includes(current)) return err(`This application is ${current.toLowerCase()} and can no longer be changed`, "action");
  if (action === "apply") {
    if (current !== "Saved") return err("You have already applied to this drive", "action");
    if (!jobOpen) return err(MSG.closed);
    return okResult({ status: "Applied" });
  }
  // withdraw
  if (!WITHDRAWABLE.includes(current)) return err("Only a submitted application can be withdrawn. Remove a saved job instead.", "action");
  return okResult({ status: "Withdrawn" });
};

/**
 * Maps the legacy `applicationStatus` body field onto a student action.
 * Returns { ok, action } | { ok, noop: true } (same status again) | error.
 */
const studentStatusAlias = (current, status) => {
  if (status === current) return okResult({ noop: true });
  if (status === "Applied") return okResult({ action: "apply" });
  if (status === "Withdrawn") return okResult({ action: "withdraw" });
  if (status === "Saved") return err("An application can't be moved back to Saved", "applicationStatus");
  if (STATUSES.includes(status)) return err(MSG.recruiterOnly, "applicationStatus");
  return err(`Must be one of: ${STATUSES.join(", ")}`, "applicationStatus");
};

const canRemove = (status) => REMOVABLE.includes(status);

/* --------------------------------------------------------------- recruiter */

// The status an application had before its latest status (from the timeline), or null
const previousStatus = (timeline = [], current) => {
  for (let i = timeline.length - 1; i >= 0; i--) {
    if (timeline[i].status !== current) return timeline[i].status;
  }
  return null;
};

const isIndex = (n) => Number.isInteger(n) && n >= 0;

const checkRound = (round, roundsCount) => {
  if (round === undefined || round === null) return err("Round is required for Interview", "round");
  if (!isIndex(round)) return err("Round must be a whole number (0-based index into the job's rounds)", "round");
  if (roundsCount <= 0) return err("This job has no selection rounds defined", "round");
  if (round >= roundsCount) return err(`Round must be between 0 and ${roundsCount - 1}`, "round");
  return null;
};

/**
 * Validates a recruiter status change.
 * @param {object} p
 * @param {string} p.current        current applicationStatus
 * @param {string} p.next           requested applicationStatus
 * @param {number} [p.round]        0-based round (required for Interview)
 * @param {number|null} [p.currentRound]
 * @param {number} [p.roundsCount]  job.rounds.length
 * @param {string|null} [p.previous] status before `current` (for Rejected corrections); null = unknown
 * @returns {{ok:true, status, currentRound, direction:"forward"|"back"} | {ok:false, error, field?}}
 */
const recruiterTransition = ({ current, next, round, currentRound = null, roundsCount = 0, previous = null }) => {
  if (!STATUSES.includes(next)) return err(`Must be one of: ${RECRUITER_TARGETS.join(", ")}`, "applicationStatus");
  if (current === "Saved") return err("Saved jobs are private to the student and can't be updated", "applicationStatus");
  if (current === "Withdrawn") return err("The student withdrew this application", "applicationStatus");
  if (!RECRUITER_TARGETS.includes(next)) return err(`Recruiters can't move an application to ${next}`, "applicationStatus");

  const cr = Number.isInteger(currentRound) ? currentRound : null;
  const forward = (newRound) => okResult({ status: next, currentRound: newRound, direction: "forward" });
  const back = (newRound) => okResult({ status: next, currentRound: newRound, direction: "back" });
  // A Rejected application may go back to the status it was rejected from (any, when unknown)
  const rejectedFrom = (s) => current === "Rejected" && (previous === null || previous === s);

  if (next === "Interview") {
    const bad = checkRound(round, roundsCount);
    if (bad) return bad;
    if (current === "Shortlisted") return forward(round);
    if (current === "Interview") {
      const at = cr ?? -1;
      if (round > at) return forward(round);
      if (round === at) return err("The candidate is already in this round", "round");
      if (round === at - 1) return back(round);
      return err("You can only move back one round at a time", "round");
    }
    if (current === "Selected" || rejectedFrom("Interview")) return back(round);
    if (current === "Applied") return err("Shortlist the candidate before scheduling an interview", "applicationStatus");
    return err(`Can't move a ${current} application to Interview`, "applicationStatus");
  }

  if (current === next) return err(`The application is already ${next}`, "applicationStatus");

  if (next === "Shortlisted") {
    if (current === "Applied") return forward(null);
    if (current === "Interview" || rejectedFrom("Shortlisted")) return back(null);
    return err(`Can't move a ${current} application to Shortlisted`, "applicationStatus");
  }

  if (next === "Applied") {
    if (current === "Shortlisted" || rejectedFrom("Applied")) return back(null);
    return err(`Can't move a ${current} application back to Applied`, "applicationStatus");
  }

  if (next === "Selected") {
    if (current === "Interview") return forward(cr);
    return err("Only a candidate in an interview round can be selected", "applicationStatus");
  }

  // next === "Rejected": allowed from Applied, Shortlisted, Interview; keeps the round reached
  if (["Applied", "Shortlisted", "Interview"].includes(current)) {
    if (round !== undefined && round !== null) {
      const bad = checkRound(round, roundsCount);
      if (bad) return bad;
      return forward(round);
    }
    return forward(cr);
  }
  return err("Move the application back to Interview before rejecting it", "applicationStatus");
};

module.exports = {
  STATUSES,
  STUDENT_ACTIONS,
  CREATE_ACTIONS,
  UPDATE_ACTIONS,
  RECRUITER_TARGETS,
  FINAL_FOR_STUDENT,
  REMOVABLE,
  MSG,
  defaultBy,
  studentCreate,
  studentAction,
  studentStatusAlias,
  canRemove,
  previousStatus,
  recruiterTransition,
};
