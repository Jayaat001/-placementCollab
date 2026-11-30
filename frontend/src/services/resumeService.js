import api, { unwrap } from "./api";

export const getResumes = async () => unwrap(await api.get("/resumes")) || [];
export const getResume = async (id) => unwrap(await api.get(`/resumes/${id}`));
export const createResume = async (payload) => unwrap(await api.post("/resumes", payload));
export const updateResume = async (id, payload) => unwrap(await api.put(`/resumes/${id}`, payload));
export const deleteResume = async (id) => unwrap(await api.delete(`/resumes/${id}`));
