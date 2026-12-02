import api, { unwrap, cleanParams } from "./api";

/** → PracticeSet[] (sorted by category, then order) */
export const getSets = async (category) =>
  unwrap(await api.get("/practice/sets", { params: cleanParams({ category }) })) || [];

/** → PracticeSet & { questions: [{ _id, question, options }] } (no answers) */
export const getSet = async (slug) => unwrap(await api.get(`/practice/sets/${slug}`));

/**
 * answers: [{ questionId, selectedIndex: number|null }], timeTakenSec: number
 * → PracticeAttempt with review
 */
export const submitAttempt = async (slug, { answers, timeTakenSec }) =>
  unwrap(await api.post(`/practice/sets/${slug}/attempts`, { answers, timeTakenSec }));

/** params: { set: slug, limit } → PracticeAttempt[] (no review) */
export const getAttempts = async (params = {}) =>
  unwrap(await api.get("/practice/attempts", { params: cleanParams(params) })) || [];

export const getAttempt = async (id) => unwrap(await api.get(`/practice/attempts/${id}`));

/** → { totalSets, setsAttempted, attempts, avgPercent, bestPercent, byCategory } */
export const getPracticeSummary = async () => unwrap(await api.get("/practice/summary"));
