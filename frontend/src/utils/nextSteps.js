// Pure "what should I do next?" guidance for a job + the student's application (contract v3).
import { daysUntil } from "./dates";
import { isJobOpen, roundName } from "./applicationWorkflow";

const PRACTICE = "/student/practice";
const DSA = "/student/dsa";
const INTERVIEW = "/student/interview";
const JOBS = "/student/jobs";

/** Classify a selection round by name → "assessment" | "technical" | "hr" | "gd" | "general". */
export const roundKind = (name = "") => {
  const s = String(name).toLowerCase();
  if (/(coding|programming|\bdsa\b|\bcode\b|hackathon)/.test(s)) return "technical";
  if (/(aptitude|assessment|\boa\b|\bmcq|written|\btest\b|quiz)/.test(s)) return "assessment";
  if (/(technical|system design|\btech\b)/.test(s)) return "technical";
  if (/(\bhr\b|human resources|managerial|behaviou?ral|culture|fitment)/.test(s)) return "hr";
  if (/(group discussion|\bgd\b)/.test(s)) return "gd";
  return "general";
};

/** Preparation links for a round. */
export const prepActionsForRound = (name) => {
  switch (roundKind(name)) {
    case "assessment":
      return [
        { label: "Take a practice test", to: PRACTICE },
        { label: "Warm up with DSA", to: DSA },
      ];
    case "technical":
      return [
        { label: "Practise DSA questions", to: DSA },
        { label: "Technical interview questions", to: INTERVIEW },
      ];
    case "hr":
      return [{ label: "Prepare HR answers", to: INTERVIEW }];
    case "gd":
      return [
        { label: "Interview & communication prep", to: INTERVIEW },
        { label: "Verbal ability practice", to: PRACTICE },
      ];
    default:
      return [
        { label: "Interview prep", to: INTERVIEW },
        { label: "Practise DSA questions", to: DSA },
      ];
  }
};

const prepTip = (name) => {
  switch (roundKind(name)) {
    case "assessment":
      return "Timed aptitude and reasoning sets are the best warm-up for an online assessment.";
    case "technical":
      return "Revise core data structures and solve a few coding problems end to end.";
    case "hr":
      return "Prepare crisp answers about yourself, your projects and why this role.";
    case "gd":
      return "Practise structuring your points clearly and listening actively.";
    default:
      return "Review the role's skills and practise explaining your projects.";
  }
};

const fmtDay = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const closesIn = (days) => (days <= 0 ? "closes today" : `closes in ${days} day${days === 1 ? "" : "s"}`);

/**
 * getNextSteps(application, job, now) → { tone, title, description, actions: [{ label, to? , action? }] }
 *   tone: "info" | "warning" | "success" | "danger" | "neutral"
 *   action: "apply" | "save" | "withdraw" | "remove" (handled by the caller)
 * `application` may be a full PlacementApplication or Job.application ({ _id, applicationStatus, currentRound }) or null.
 */
export function getNextSteps(application, job, now = Date.now()) {
  const j = job || application?.job || null;
  const rounds = Array.isArray(j?.rounds) ? j.rounds.filter(Boolean) : [];
  const company = j?.company || "the company";
  const status = application?.applicationStatus || null;
  const open = isJobOpen(j, now);
  const days = j?.deadline ? daysUntil(j.deadline, now) : null;
  const firstRound = rounds[0] || "";

  if (!j && application) {
    return {
      tone: "neutral",
      title: "Prep resource entry",
      description: "This entry was added from a placement prep resource. Browse Jobs & Drives to apply to sample openings.",
      actions: [{ label: "Browse jobs & drives", to: JOBS }],
    };
  }

  // Not tracked yet
  if (!status) {
    if (!open) {
      return {
        tone: "neutral",
        title: "Applications are closed",
        description: `The deadline for ${company} has passed. Keep an eye on open drives with similar roles.`,
        actions: [{ label: "Browse open drives", to: JOBS }],
      };
    }
    const soon = days != null && days <= 3;
    return {
      tone: soon ? "warning" : "info",
      title: soon ? `Apply soon — ${closesIn(days)}` : "Interested in this role?",
      description: soon
        ? `Applications for ${company} ${closesIn(days)}. Apply now, or save it to your tracker to decide later.`
        : `Apply now${j?.deadline ? ` (deadline ${fmtDay(j.deadline)})` : ""}, or save it to your tracker and apply later.`,
      actions: [
        { label: "Apply now", action: "apply" },
        { label: "Save for later", action: "save" },
      ],
    };
  }

  switch (status) {
    case "Saved": {
      if (!open) {
        return {
          tone: "neutral",
          title: "This drive closed before you applied",
          description: "You can remove it from your tracker and look for similar open roles.",
          actions: [
            { label: "Remove from tracker", action: "remove" },
            { label: "Browse open drives", to: JOBS },
          ],
        };
      }
      if (days != null && days <= 3) {
        return {
          tone: "warning",
          title: `Apply before it closes — ${closesIn(days)}`,
          description: `You saved ${company} but haven't applied yet. The deadline is ${fmtDay(j.deadline)}.`,
          actions: [{ label: "Apply now", action: "apply" }],
        };
      }
      return {
        tone: "info",
        title: "You haven't applied yet",
        description: `${company} is in your saved list.${j?.deadline ? ` Apply before ${fmtDay(j.deadline)}.` : ""} Review the eligibility and selection rounds first.`,
        actions: [{ label: "Apply now", action: "apply" }],
      };
    }
    case "Applied": {
      const prep = firstRound
        ? prepActionsForRound(firstRound)
        : [
            { label: "Take a practice test", to: PRACTICE },
            { label: "Practise DSA questions", to: DSA },
          ];
      return {
        tone: "info",
        title: "Application submitted — awaiting shortlist",
        description: firstRound
          ? `The recruiter at ${company} will review applications. Meanwhile, get ready for round 1: ${firstRound}. ${prepTip(firstRound)}`
          : `The recruiter at ${company} will review applications. Meanwhile, keep practising aptitude and coding.`,
        actions: prep,
      };
    }
    case "Shortlisted": {
      return {
        tone: "success",
        title: firstRound ? `You're shortlisted — prepare for ${firstRound}` : "You're shortlisted",
        description: firstRound
          ? `${company} shortlisted you. Round 1 of ${rounds.length} is ${firstRound}. ${prepTip(firstRound)}`
          : `${company} shortlisted you. Watch for the recruiter's update with the next round.`,
        actions: firstRound ? prepActionsForRound(firstRound) : [{ label: "Interview prep", to: INTERVIEW }],
      };
    }
    case "Interview": {
      const i = Number.isInteger(application.currentRound) ? application.currentRound : 0;
      const name = roundName(rounds, i) || `Round ${i + 1}`;
      const after = roundName(rounds, i + 1);
      const total = rounds.length;
      return {
        tone: "info",
        title: `Up next: ${name}`,
        description: `${total ? `Round ${Math.min(i + 1, total)} of ${total} at ${company}. ` : ""}${prepTip(name)} ${
          after ? `After this comes ${after}.` : "This is the final round before the decision."
        }`,
        actions: prepActionsForRound(name),
      };
    }
    case "Selected":
      return {
        tone: "success",
        title: "Congratulations — you've been selected!",
        description:
          "Sample next steps: in a real drive you'd receive an offer letter by email. Check the CTC, joining date and location, then accept before the offer deadline. (Sample data — no real offer is made.)",
        actions: [
          { label: "Polish your resume", to: "/student/resume" },
          { label: "Explore more roles", to: JOBS },
        ],
      };
    case "Rejected": {
      const stopped = Number.isInteger(application.currentRound) ? roundName(rounds, application.currentRound) : "";
      return {
        tone: "danger",
        title: "Not selected this time",
        description: `${stopped ? `Your application stopped at ${stopped}. ` : ""}Every drive is practice for the next one — review what felt hard and keep going. Plenty of roles are still open.`,
        actions: [
          { label: "Browse open drives", to: JOBS },
          { label: stopped && roundKind(stopped) === "technical" ? "Practise DSA" : "Take a practice test", to: stopped && roundKind(stopped) === "technical" ? DSA : PRACTICE },
        ],
      };
    }
    case "Withdrawn":
      return {
        tone: "neutral",
        title: "You withdrew this application",
        description: "The recruiter won't consider it any further. You can remove it from your tracker or look for other roles.",
        actions: [
          { label: "Remove from tracker", action: "remove" },
          { label: "Browse open drives", to: JOBS },
        ],
      };
    default:
      return {
        tone: "neutral",
        title: "Keep preparing",
        description: "Check back for updates from the recruiter.",
        actions: [{ label: "Browse jobs & drives", to: JOBS }],
      };
  }
}

export default getNextSteps;
