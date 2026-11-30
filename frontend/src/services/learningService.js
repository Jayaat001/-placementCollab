import api, { unwrap } from "./api";

export const getPaths = async () => unwrap(await api.get("/learning/paths")) || [];
export const getPath = async (slug) => unwrap(await api.get(`/learning/paths/${slug}`));
export const updateProgress = async (topicId, completed) =>
  unwrap(await api.put(`/learning/progress/${topicId}`, { completed }));
