// Deterministic, accessible colour pairs for monograms and avatars.
// Every pair keeps white text at ≥ 4.5:1 contrast on the background.
export const MONOGRAM_COLORS = [
  { bg: "#2554E8", fg: "#FFFFFF" }, // royal blue
  { bg: "#6D4FD8", fg: "#FFFFFF" }, // violet
  { bg: "#0F766E", fg: "#FFFFFF" }, // teal
  { bg: "#B45309", fg: "#FFFFFF" }, // amber-brown
  { bg: "#BE185D", fg: "#FFFFFF" }, // raspberry
  { bg: "#1D4ED8", fg: "#FFFFFF" }, // deep blue
  { bg: "#047857", fg: "#FFFFFF" }, // emerald
  { bg: "#9333EA", fg: "#FFFFFF" }, // purple
  { bg: "#C2410C", fg: "#FFFFFF" }, // orange
  { bg: "#0E7490", fg: "#FFFFFF" }, // cyan
  { bg: "#13285A", fg: "#FFFFFF" }, // navy
  { bg: "#4D7C0F", fg: "#FFFFFF" }, // olive
];

/** Stable 32-bit string hash (FNV-1a). */
export const hashString = (s = "") => {
  let h = 0x811c9dc5;
  const str = String(s);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

export const colorFor = (key = "") => MONOGRAM_COLORS[hashString(String(key).trim().toLowerCase()) % MONOGRAM_COLORS.length];

/** "Northwind Labs" → "NL", "acme" → "AC" */
export const monogram = (name = "") => {
  const words = String(name).trim().split(/[\s\-_.&]+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

/** Score band colour for percentages (green ≥75, blue ≥50, amber ≥30, else rose). Always paired with text. */
export const scoreTone = (pct) => (pct >= 75 ? "#059669" : pct >= 50 ? "#2554E8" : pct >= 30 ? "#D97706" : "#E11D48");
