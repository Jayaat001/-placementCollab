import api, { unwrap, cleanParams } from "./api";

/** Signal the app shell (sidebar count, notifications) that the tracker changed. */
export const APPLICATIONS_CHANGED = "careerpath:applications-changed";
const notifyChanged = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(APPLICATIONS_CHANGED));
};

export const getResources = async (category) =>
  unwrap(await api.get("/placement/resources", { params: cleanParams({ category }) })) || [];

/** → PlacementApplication[] (job-based rows have `job`; legacy rows have `resource`) */
export const getApplications = async () => unwrap(await api.get("/placement/applications")) || [];

/**
 * Track a job (v3): { jobId, action?: "save"|"apply", notes? }. `action` defaults to "save" on the server.
 * Legacy { resourceId, applicationStatus } is still accepted by the API.
 */
export const createApplication = async ({ jobId, resourceId, action, applicationStatus, notes }) => {
  const created = unwrap(await api.post("/placement/applications", cleanParams({ jobId, resourceId, action, applicationStatus, notes })));
  notifyChanged();
  return created;
};

/** Save a job to the tracker (status Saved). */
export const saveJob = (jobId) => createApplication({ jobId, action: "save" });
/** Apply straight from the job page (status Applied). */
export const applyToJob = (jobId) => createApplication({ jobId, action: "apply" });

/** Student action on an existing row: "apply" (from Saved) | "withdraw" (from Applied/Shortlisted/Interview). */
export const applicationAction = async (id, action) => {
  const updated = unwrap(await api.patch(`/placement/applications/${id}`, { action }));
  notifyChanged();
  return updated;
};
export const applyApplication = (id) => applicationAction(id, "apply");
export const withdrawApplication = (id) => applicationAction(id, "withdraw");

/**
 * Recruiter-made updates across the student's applications, newest first:
 * [{ applicationId, job: { _id, company, title }, status, at, round, roundName, message }]
 */
export const getUpdates = async (limit = 20) => {
  const data = unwrap(await api.get("/placement/updates", { params: cleanParams({ limit }) }));
  return Array.isArray(data) ? data : [];
};

/** changes: { notes? } (job rows) — legacy resource rows also accept { applicationStatus } */
export const updateApplication = async (id, changes) => {
  const updated = unwrap(await api.patch(`/placement/applications/${id}`, changes));
  notifyChanged();
  return updated;
};

export const deleteApplication = async (id) => {
  const res = unwrap(await api.delete(`/placement/applications/${id}`));
  notifyChanged();
  return res;
};
