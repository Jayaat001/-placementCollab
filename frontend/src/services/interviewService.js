import api, { unwrap, unwrapList, cleanParams } from "./api";

export const getCategories = async () => unwrap(await api.get("/interview/categories")) || [];

/** params: { category, difficulty, q, bookmarked, completed: "true"|"false"|"", page, limit } → { items, meta } */
export const getQuestions = async (params = {}) =>
  unwrapList(await api.get("/interview/questions", { params: cleanParams(params) }));

export const updateProgress = async (questionId, completed) =>
  unwrap(await api.put(`/interview/progress/${questionId}`, { completed }));

export const getSummary = async () => unwrap(await api.get("/interview/progress/summary"));

export const getMock = async ({ category, count = 5 } = {}) =>
  unwrap(await api.get("/interview/mock", { params: cleanParams({ category, count }) })) || [];
