// Server-side grading for practice sets. Answers never leave the server before grading.

const percentOf = (score, total) => (total > 0 ? Math.round((score / total) * 100) : 0);

/**
 * @param {object} set      lean PracticeSet (with questions incl. answerIndex)
 * @param {Array<{questionId, selectedIndex}>} answers
 * @returns {{ score, total, percent, review }}
 * Unanswered, missing or out-of-range answers count as wrong. The first answer for a question wins.
 */
const gradeAttempt = (set, answers = []) => {
  const selected = new Map();
  for (const a of answers) {
    if (!a || a.questionId == null) continue;
    const key = String(a.questionId);
    if (!selected.has(key)) selected.set(key, a.selectedIndex ?? null);
  }

  const review = (set.questions || []).map((q) => {
    const raw = selected.has(String(q._id)) ? selected.get(String(q._id)) : null;
    const selectedIndex = Number.isInteger(raw) && raw >= 0 && raw < q.options.length ? raw : null;
    return {
      questionId: q._id,
      question: q.question,
      options: q.options,
      selectedIndex,
      answerIndex: q.answerIndex,
      correct: selectedIndex !== null && selectedIndex === q.answerIndex,
      explanation: q.explanation || "",
    };
  });
  const score = review.filter((r) => r.correct).length;
  const total = review.length;
  return { score, total, percent: percentOf(score, total), review };
};

// Validates admin-supplied questions; returns an errors map (empty when valid)
const validateQuestions = (questions, { required }) => {
  const errors = {};
  if (questions === undefined) {
    if (required) errors.questions = "At least one question is required";
    return errors;
  }
  if (!Array.isArray(questions) || questions.length === 0) {
    errors.questions = "At least one question is required";
    return errors;
  }
  questions.forEach((q, i) => {
    const p = `questions.${i}`;
    if (!q || typeof q !== "object") {
      errors[p] = "Each question must be an object";
      return;
    }
    if (typeof q.question !== "string" || !q.question.trim()) errors[`${p}.question`] = "Question text is required";
    const opts = q.options;
    if (!Array.isArray(opts) || opts.length < 2 || opts.length > 6) {
      errors[`${p}.options`] = "Each question needs 2-6 options";
    } else if (opts.some((o) => typeof o !== "string" || !o.trim())) {
      errors[`${p}.options`] = "Options must be non-empty text";
    }
    const n = Array.isArray(opts) ? opts.length : 0;
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= n) {
      errors[`${p}.answerIndex`] = "answerIndex must point to one of the options";
    }
    if (q.explanation !== undefined && q.explanation !== null && typeof q.explanation !== "string") {
      errors[`${p}.explanation`] = "Explanation must be text";
    }
  });
  return errors;
};

module.exports = { gradeAttempt, percentOf, validateQuestions };
