/**
 * Body-temperature triage used to demo TesterMaster.
 *
 * Planted defect: the intended spec says 38.0 °C or higher is a fever,
 * but the comparison below uses `>` instead of `>=`.
 */
export function classify(celsius) {
  if (celsius < 35.0) return "hypothermia";
  if (celsius < 37.5) return "normal";
  if (celsius > 38.0) return "fever"; // should be >= 38.0
  return "low_grade";
}
