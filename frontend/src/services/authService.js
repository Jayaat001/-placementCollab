import api, { unwrap } from "./api";

/** → { token, user } */
export const login = async ({ email, password }) => unwrap(await api.post("/auth/login", { email, password }));

/** → { token, user } */
export const register = async ({ name, email, password, role }) =>
  unwrap(await api.post("/auth/register", { name, email, password, role }));

export const getMe = async () => unwrap(await api.get("/auth/me"));

/** → the server's confirmation message */
export const forgotPassword = async (email) => {
  const res = await api.post("/auth/forgot-password", { email });
  return res?.data?.message || "If an account exists, reset instructions would be sent. (Demo — no email is sent.)";
};
