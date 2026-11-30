import api, { unwrap, unwrapList, cleanParams } from "./api";

export const getOverview = async () => unwrap(await api.get("/admin/overview"));
export const getAnalytics = async () => unwrap(await api.get("/admin/analytics"));

// Users
export const getUsers = async (params = {}) =>
  unwrapList(await api.get("/admin/users", { params: cleanParams(params) }));
export const createUser = async (body) => unwrap(await api.post("/admin/users", body));
/** body: { name?, role?, isActive? } */
export const updateUser = async (id, body) => unwrap(await api.patch(`/admin/users/${id}`, body));
export const deleteUser = async (id) => unwrap(await api.delete(`/admin/users/${id}`));

export const getStudents = async (params = {}) =>
  unwrapList(await api.get("/admin/students", { params: cleanParams(params) }));

/** Generic content CRUD: GET / (paginated, q), POST /, PUT /:id, DELETE /:id */
const crud = (base) => ({
  list: async (params = {}) => unwrapList(await api.get(`/admin/${base}`, { params: cleanParams(params) })),
  create: async (body) => unwrap(await api.post(`/admin/${base}`, body)),
  update: async (id, body) => unwrap(await api.put(`/admin/${base}/${id}`, body)),
  remove: async (id) => unwrap(await api.delete(`/admin/${base}/${id}`)),
});

export const dsaTopicsAdmin = crud("dsa/topics");
export const dsaQuestionsAdmin = crud("dsa/questions");
export const interviewCategoriesAdmin = crud("interview/categories");
export const interviewQuestionsAdmin = crud("interview/questions");
export const placementResourcesAdmin = crud("placement-resources");
export const learningPathsAdmin = crud("learning/paths");
export const learningTopicsAdmin = crud("learning/topics");
