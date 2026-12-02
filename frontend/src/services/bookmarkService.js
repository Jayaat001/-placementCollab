import api, { unwrap, cleanParams } from "./api";

/** type: "dsa" | "interview" | "learning" | "placement" | "job" (optional) */
export const getBookmarks = async (type) =>
  unwrap(await api.get("/bookmarks", { params: cleanParams({ type }) })) || [];

/** → { bookmarked, bookmark } */
export const toggleBookmark = async (resourceType, resourceId) =>
  unwrap(await api.post("/bookmarks/toggle", { resourceType, resourceId }));

export const deleteBookmark = async (id) => unwrap(await api.delete(`/bookmarks/${id}`));
