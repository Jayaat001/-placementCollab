import api, { unwrap, cleanParams } from "./api";

export const getResources = async (category) =>
  unwrap(await api.get("/placement/resources", { params: cleanParams({ category }) })) || [];

export const getApplications = async () => unwrap(await api.get("/placement/applications")) || [];

export const createApplication = async ({ resourceId, applicationStatus, notes }) =>
  unwrap(await api.post("/placement/applications", cleanParams({ resourceId, applicationStatus, notes })));

/** changes: { applicationStatus?, notes? } */
export const updateApplication = async (id, changes) =>
  unwrap(await api.patch(`/placement/applications/${id}`, changes));

export const deleteApplication = async (id) => unwrap(await api.delete(`/placement/applications/${id}`));
