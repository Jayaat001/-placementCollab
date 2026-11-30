import api, { unwrap } from "./api";

export const getProfile = async () => unwrap(await api.get("/profile/me"));
export const updateProfile = async (payload) => unwrap(await api.put("/profile/me", payload));

/** → { avatar: "/uploads/<file>" } */
export const uploadAvatar = async (file) => {
  const form = new FormData();
  form.append("avatar", file);
  return unwrap(await api.post("/uploads/avatar", form, { headers: { "Content-Type": "multipart/form-data" } }));
};
