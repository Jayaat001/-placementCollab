// completion = % of the 8 checks met
const nonEmpty = (v) => typeof v === "string" && v.trim() !== "";
const len = (a) => (Array.isArray(a) ? a.length : 0);

const resumeCompletion = (r = {}) => {
  const p = r.personalInfo || {};
  const checks = [
    nonEmpty(p.fullName),
    nonEmpty(p.email),
    nonEmpty(p.phone),
    nonEmpty(r.summary),
    len(r.education) >= 1,
    len(r.skills) >= 3,
    len(r.projects) >= 1,
    len(r.experience) + len(r.internships) + len(r.certifications) >= 1,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

const readinessScore = ({ dsaPct, interviewPct, resumePct, learningPct }) =>
  Math.round(0.35 * dsaPct + 0.25 * interviewPct + 0.2 * resumePct + 0.2 * learningPct);

module.exports = { resumeCompletion, readinessScore };
