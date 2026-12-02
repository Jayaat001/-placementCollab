/** Application status tokens: each status has its own hue and dot so they read apart. */
export const APP_STATUS_STYLES = {
  Saved: { pill: "bg-slate-100 text-slate-700 ring-slate-200", dot: "bg-slate-400" },
  Applied: { pill: "bg-primary-50 text-primary-700 ring-primary-200", dot: "bg-primary" },
  Shortlisted: { pill: "bg-cyan-50 text-cyan-800 ring-cyan-200", dot: "bg-cyan-600" },
  Interview: { pill: "bg-lavender-50 text-lavender-700 ring-lavender-200", dot: "bg-lavender-600" },
  Selected: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  Rejected: { pill: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
  // Withdrawn is neutral but distinct from Saved: warm stone hue, dashed ring and a hollow dot
  Withdrawn: { pill: "bg-stone-100 text-stone-600 ring-stone-300", dot: "bg-white ring-[1.5px] ring-inset ring-stone-400", bar: "bg-stone-300", dashed: true },
};
