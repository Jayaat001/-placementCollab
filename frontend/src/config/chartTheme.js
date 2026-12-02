// Categorical chart palette (validated with the dataviz palette checker: lightness band,
// chroma floor, adjacent CVD separation and normal-vision floor all pass on white).
// Several slots sit below 3:1 contrast, so every ChartCard offers a data-table view as relief.
// Assign in fixed order; colour follows the entity, never its rank.
export const SERIES = ["#2554E8", "#F47230", "#00B894", "#F2A600", "#EE7FAC"];

export const CHART = {
  grid: "#E2E8F0",
  axis: "#64748B",
  text: "#0F172A",
  muted: "#CBD5E1",
  tooltipStyle: {
    borderRadius: 10,
    border: "1px solid #E2E8F0",
    boxShadow: "0 8px 24px rgba(15,23,42,0.10)",
    fontSize: 12,
  },
  tick: { fill: "#64748B", fontSize: 12 },
};

// Status colours (reserved; always paired with a text label in the UI)
export const STATUS_COLORS = {
  Saved: "#94A3B8",
  Applied: "#2554E8",
  Shortlisted: "#0891B2",
  Interview: "#6D4FD8",
  Selected: "#059669",
  Rejected: "#E11D48",
  Withdrawn: "#A8A29E",
};
