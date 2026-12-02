/** Read a possibly dotted path ("eligibility.minCgpa") from an object. */
export const getPath = (obj, path) => String(path).split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

/** Write a possibly dotted path into an object (mutates, creating intermediate objects). */
export const setPath = (obj, path, value) => {
  const keys = String(path).split(".");
  let cur = obj;
  keys.slice(0, -1).forEach((k) => {
    if (!cur[k] || typeof cur[k] !== "object") cur[k] = {};
    cur = cur[k];
  });
  cur[keys[keys.length - 1]] = value;
  return obj;
};
