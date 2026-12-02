import api, { unwrap, unwrapList, cleanParams } from "./api";

/**
 * params: { q, type, workMode, location, status: "open"|"closed"|"all", sort: "deadline"|"newest"|"ctc", page, limit }
 * → { items: Job[], meta }
 */
export const getJobs = async (params = {}) => unwrapList(await api.get("/jobs", { params: cleanParams(params) }));

/** → { types, workModes, locations } */
export const getJobFilters = async () => {
  const data = unwrap(await api.get("/jobs/filters")) || {};
  return {
    types: Array.isArray(data.types) ? data.types : [],
    workModes: Array.isArray(data.workModes) ? data.workModes : [],
    locations: Array.isArray(data.locations) ? data.locations : [],
  };
};

/** → Job & { similar: Job[] } */
export const getJob = async (id) => unwrap(await api.get(`/jobs/${id}`));
