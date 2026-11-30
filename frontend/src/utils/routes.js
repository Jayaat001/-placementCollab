export const dashboardPathFor = (role) => (role ? `/${role}/dashboard` : "/login");

/** After login, only return to the intended page if it belongs to the user's own role area. */
export const resolveRedirect = (from, role) => {
  if (typeof from === "string" && role && from.startsWith(`/${role}/`)) return from;
  return dashboardPathFor(role);
};
