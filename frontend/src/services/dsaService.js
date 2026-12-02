import api, { unwrap, unwrapList, cleanParams } from "./api";

export const getTopics = async () => unwrap(await api.get("/dsa/topics")) || [];

/** params: { topic, difficulty, q, bookmarked, status, page, limit } → { items, meta } */
export const getQuestions = async (params = {}) =>
  unwrapList(await api.get("/dsa/questions", { params: cleanParams(params) }));

export const getQuestion = async (id) => unwrap(await api.get(`/dsa/questions/${id}`));

/** status: "Not Started" | "Attempted" | "Solved" */
export const updateProgress = async (questionId, status) =>
  unwrap(await api.put(`/dsa/progress/${questionId}`, { status }));

export const getSummary = async () => unwrap(await api.get("/dsa/progress/summary"));

/** v3 code workspace → CodeDraft[] ({ language, code, updatedAt }) for this question */
export const getCode = async (questionId) => {
  const data = unwrap(await api.get(`/dsa/questions/${questionId}/code`));
  return Array.isArray(data) ? data : [];
};

/** Upsert a draft: { language, code } → CodeDraft */
export const saveCode = async (questionId, { language, code }) =>
  unwrap(await api.put(`/dsa/questions/${questionId}/code`, { language, code }));

/** Reset (delete) one language's draft. */
export const deleteCode = async (questionId, language) =>
  unwrap(await api.delete(`/dsa/questions/${questionId}/code/${encodeURIComponent(language)}`));
