import api, { unwrap } from "./api";

export const getStudentDashboard = async () => unwrap(await api.get("/dashboard/student"));
export const getUserDashboard = async () => unwrap(await api.get("/dashboard/user"));
