import type { Detail } from "./score";
export function explanation(d: Detail) {
  const gaps = d.rows
    .filter((r) => r.left === null || r.right === null)
    .map((r) => r.label);
  const concerns = d.rows
    .filter((r) => r.left === 0 || r.right === 0)
    .map((r) => r.label);
  return [
    d.coverage < 50
      ? "Limited evidence. Review carefully."
      : "Both directions meet the chosen threshold.",
    gaps.length ? "Missing or uncertain: " + gaps.join(", ") : "",
    concerns.length ? "Differences: " + concerns.join(", ") : "",
    "Check personal values and red flags manually before approval.",
  ]
    .filter(Boolean)
    .join(" ");
}
