import { DEMO_NOW, addDays } from "./formats";
import { clamp, pick, round } from "./rng";
import { HERO_WELL_ID, WELLS, getWell, heroWell } from "./wells";

/** All records below are synthetic demo content. */

export type Severity = "critical" | "high" | "medium" | "low";
export type AlertState = "open" | "ack" | "closed";

export interface AlertItem {
  id: string;
  wellId: string;
  title: string;
  detail: string;
  severity: Severity;
  category: "SRP" | "CSS" | "Integrity" | "Data" | "Model";
  raisedAt: string;
  state: AlertState;
  recommendation: string;
  confidencePct: number;
}

export const ALERTS: AlertItem[] = [
  {
    id: "ALM-1041",
    wellId: "BGW-08",
    title: "Pump fillage decay — incomplete fill signature",
    detail:
      "Modelled fillage has fallen from 84% to 63% over 9 days while fluid level rose 48 m. Dynamometer surrogate shows a rounded upstroke consistent with gas interference.",
    severity: "high",
    category: "SRP",
    raisedAt: addDays(DEMO_NOW, -0.4).toISOString(),
    state: "open",
    recommendation: "Reduce SPM 6.4 → 5.5 and extend stroke to 120 in; re-evaluate after 24 h.",
    confidencePct: 78,
  },
  {
    id: "ALM-1038",
    wellId: "BGW-06",
    title: "Well down — motor load flatline",
    detail: "Motor load dropped to 0% with no stop command logged. Runtime 0% for 14 h.",
    severity: "critical",
    category: "SRP",
    raisedAt: addDays(DEMO_NOW, -0.7).toISOString(),
    state: "open",
    recommendation: "Dispatch crew for electrical inspection; check prime mover and belt condition.",
    confidencePct: 91,
  },
  {
    id: "ALM-1036",
    wellId: "BGW-03",
    title: "Steam-oil ratio drifting above target band",
    detail: "Rolling 14-day SOR at 5.9 vs 4.6 target. Heat efficiency surrogate at 51%.",
    severity: "high",
    category: "CSS",
    raisedAt: addDays(DEMO_NOW, -1.2).toISOString(),
    state: "ack",
    recommendation: "Cut cycle steam volume 20% and raise injection rate to shorten injection window.",
    confidencePct: 72,
  },
  {
    id: "ALM-1034",
    wellId: "BGW-11",
    title: "Soak period exceeding modelled optimum",
    detail: "Soak at day 11 vs modelled optimum of 6-7 days. Deferred production accumulating.",
    severity: "medium",
    category: "CSS",
    raisedAt: addDays(DEMO_NOW, -1.9).toISOString(),
    state: "open",
    recommendation: "Bring well back on production; log actual response for model retraining.",
    confidencePct: 69,
  },
  {
    id: "ALM-1031",
    wellId: "BGW-09",
    title: "Workover overrun vs plan",
    detail: "Rod-string workover at day 6 of a planned 4-day scope.",
    severity: "medium",
    category: "Integrity",
    raisedAt: addDays(DEMO_NOW, -2.4).toISOString(),
    state: "ack",
    recommendation: "Review rod guide spacing before restart to avoid repeat failure.",
    confidencePct: 64,
  },
  {
    id: "ALM-1029",
    wellId: "BGW-02",
    title: "Wellhead temperature sensor stale",
    detail: "Channel unchanged for 26 consecutive readings — suspected frozen tag.",
    severity: "medium",
    category: "Data",
    raisedAt: addDays(DEMO_NOW, -3.1).toISOString(),
    state: "open",
    recommendation: "Flag tag as unhealthy; twin falls back to modelled temperature.",
    confidencePct: 88,
  },
  {
    id: "ALM-1027",
    wellId: "BGW-05",
    title: "Rod stress in upper band",
    detail: "Rod loading surrogate at 86% of assumed allowable for the current stroke/SPM pair.",
    severity: "high",
    category: "Integrity",
    raisedAt: addDays(DEMO_NOW, -3.8).toISOString(),
    state: "open",
    recommendation: "Trade SPM down and stroke up to hold displacement at lower peak load.",
    confidencePct: 75,
  },
  {
    id: "ALM-1024",
    wellId: "BGW-12",
    title: "Model drift — prediction residual widening",
    detail: "7-day mean absolute error on oil rate rose from 3.1 to 6.8 bopd.",
    severity: "low",
    category: "Model",
    raisedAt: addDays(DEMO_NOW, -4.6).toISOString(),
    state: "open",
    recommendation: "Queue well for surrogate re-fit at next scheduled retraining window.",
    confidencePct: 58,
  },
  {
    id: "ALM-1021",
    wellId: "BGW-04",
    title: "Water cut step change",
    detail: "Water cut up 6.2 points in 5 days without a steam event — possible channelling.",
    severity: "medium",
    category: "CSS",
    raisedAt: addDays(DEMO_NOW, -5.2).toISOString(),
    state: "open",
    recommendation: "Run interference review with neighbouring Pad B injector before next cycle.",
    confidencePct: 61,
  },
];

export type RecState = "pending" | "accepted" | "rejected" | "deferred";

export interface Recommendation {
  id: string;
  wellId: string;
  headline: string;
  rationale: string;
  actions: { param: string; from: string; to: string }[];
  expected: { label: string; value: string }[];
  confidencePct: number;
  priority: Severity;
  guardrails: string[];
  state: RecState;
}

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "REC-2207",
    wellId: HERO_WELL_ID,
    headline: "Rebalance SRP set-point to recover pump fillage",
    rationale:
      "The twin attributes the production shortfall to pump-off rather than reservoir depletion: inflow surrogate is 12% above lifted volume while fillage sits at 63%. Lowering SPM and lengthening the stroke keeps displacement roughly constant at a lower peak rod load.",
    actions: [
      { param: "Pump speed (SPM)", from: "6.4", to: "5.5" },
      { param: "Stroke length (in)", from: "108", to: "120" },
      { param: "Choke opening (%)", from: "68", to: "74" },
    ],
    expected: [
      { label: "Fillage", value: "63% → 76% (modelled)" },
      { label: "Oil rate", value: "+5.2 bopd (modelled)" },
      { label: "Failure risk", value: "-9 points" },
      { label: "Energy / bbl", value: "-9%" },
    ],
    confidencePct: 78,
    priority: "high",
    guardrails: [
      "Hold rod loading below 82% of assumed allowable.",
      "Do not exceed 120 in stroke for the installed unit geometry.",
      "Review with lift engineer before field execution.",
    ],
    state: "pending",
  },
  {
    id: "REC-2205",
    wellId: "BGW-03",
    headline: "Trim cycle steam volume by 20% and shorten injection window",
    rationale:
      "Heat-efficiency surrogate shows the last 25% of injected steam contributed under 6% of incremental cycle oil. A shorter, hotter injection window delivers similar heat to the near-wellbore region at a materially better steam-oil ratio.",
    actions: [
      { param: "Cycle steam (t)", from: "1 980", to: "1 585" },
      { param: "Injection rate (t/d)", from: "104", to: "128" },
      { param: "Soak (days)", from: "4", to: "7" },
    ],
    expected: [
      { label: "SOR", value: "5.9 → 4.7" },
      { label: "Cycle oil", value: "-3% (modelled)" },
      { label: "Steam cost", value: "-₹5.7 lakh / cycle" },
    ],
    confidencePct: 72,
    priority: "high",
    guardrails: [
      "Steam generator must sustain 128 t/d without pressure excursion.",
      "Verify casing design temperature before raising steam temperature.",
    ],
    state: "pending",
  },
  {
    id: "REC-2203",
    wellId: "BGW-11",
    headline: "End soak and return well to production",
    rationale:
      "Modelled mobility gain from additional soak days is now under 1% per day while deferred production is roughly 41 bopd. The twin's optimum soak for this cycle size is 6-7 days.",
    actions: [{ param: "Soak (days)", from: "11", to: "7 (end now)" }],
    expected: [
      { label: "Deferred oil recovered", value: "≈ 160 bbl" },
      { label: "Cycle length", value: "-4 days" },
    ],
    confidencePct: 69,
    priority: "medium",
    guardrails: ["Confirm wellhead temperature has fallen within lift-equipment limits."],
    state: "pending",
  },
  {
    id: "REC-2201",
    wellId: "BGW-05",
    headline: "De-rate pump speed to extend rod-string life",
    rationale:
      "Rod loading surrogate at 86% with 412 days since last failure. Historical synthetic failures in this band cluster within 60-90 days.",
    actions: [
      { param: "Pump speed (SPM)", from: "8.1", to: "7.0" },
      { param: "Stroke length (in)", from: "86", to: "100" },
    ],
    expected: [
      { label: "Rod stress", value: "86% → 74%" },
      { label: "Oil rate", value: "-1.2 bopd (modelled)" },
      { label: "Failure risk", value: "-18 points" },
    ],
    confidencePct: 75,
    priority: "medium",
    guardrails: ["Confirm gearbox torque rating at longer stroke."],
    state: "pending",
  },
];

export interface MaintenanceItem {
  id: string;
  wellId: string;
  task: string;
  type: "Predictive" | "Preventive" | "Corrective";
  dueDays: number;
  crew: string;
  hours: number;
  riskIfDeferred: Severity;
  status: "Planned" | "Scheduled" | "In progress" | "Complete";
}

export const MAINTENANCE: MaintenanceItem[] = [
  {
    id: "WO-5512",
    wellId: "BGW-06",
    task: "Prime mover electrical inspection and restart",
    type: "Corrective",
    dueDays: 0,
    crew: "Crew A",
    hours: 6,
    riskIfDeferred: "critical",
    status: "In progress",
  },
  {
    id: "WO-5509",
    wellId: "BGW-08",
    task: "Dynamometer survey and pump set-point verification",
    type: "Predictive",
    dueDays: 2,
    crew: "Crew B",
    hours: 4,
    riskIfDeferred: "high",
    status: "Scheduled",
  },
  {
    id: "WO-5507",
    wellId: "BGW-05",
    task: "Rod guide spacing review and polished rod change",
    type: "Predictive",
    dueDays: 6,
    crew: "Crew A",
    hours: 10,
    riskIfDeferred: "high",
    status: "Planned",
  },
  {
    id: "WO-5504",
    wellId: "BGW-09",
    task: "Rod-string workover completion and restart test",
    type: "Corrective",
    dueDays: 1,
    crew: "Rig 2",
    hours: 26,
    riskIfDeferred: "medium",
    status: "In progress",
  },
  {
    id: "WO-5501",
    wellId: "BGW-02",
    task: "Wellhead temperature transmitter replacement",
    type: "Preventive",
    dueDays: 4,
    crew: "Instrument",
    hours: 3,
    riskIfDeferred: "medium",
    status: "Scheduled",
  },
  {
    id: "WO-5498",
    wellId: "BGW-12",
    task: "Stuffing box repack and leak check",
    type: "Preventive",
    dueDays: 9,
    crew: "Crew C",
    hours: 3,
    riskIfDeferred: "low",
    status: "Planned",
  },
  {
    id: "WO-5495",
    wellId: "BGW-01",
    task: "Steam line insulation survey ahead of next cycle",
    type: "Preventive",
    dueDays: 12,
    crew: "Crew C",
    hours: 8,
    riskIfDeferred: "low",
    status: "Planned",
  },
];

export interface DataChannel {
  tag: string;
  description: string;
  coveragePct: number;
  freshnessMin: number;
  status: "healthy" | "degraded" | "stale";
  source: string;
}

export const DATA_CHANNELS: DataChannel[] = [
  { tag: "WH_TEMP", description: "Wellhead temperature", coveragePct: 97.4, freshnessMin: 2, status: "healthy", source: "Synthetic SCADA emulator" },
  { tag: "WH_PRESS", description: "Wellhead pressure", coveragePct: 98.9, freshnessMin: 2, status: "healthy", source: "Synthetic SCADA emulator" },
  { tag: "MOTOR_LOAD", description: "SRP motor load", coveragePct: 95.1, freshnessMin: 3, status: "healthy", source: "Synthetic controller feed" },
  { tag: "SPM", description: "Strokes per minute", coveragePct: 99.2, freshnessMin: 3, status: "healthy", source: "Synthetic controller feed" },
  { tag: "FLUID_LEVEL", description: "Annular fluid level", coveragePct: 74.6, freshnessMin: 260, status: "degraded", source: "Manual sonolog (synthetic)" },
  { tag: "STEAM_FLOW", description: "Steam injection rate", coveragePct: 92.8, freshnessMin: 5, status: "healthy", source: "Synthetic metering" },
  { tag: "STEAM_QUAL", description: "Steam quality at wellhead", coveragePct: 61.3, freshnessMin: 720, status: "degraded", source: "Periodic sample (synthetic)" },
  { tag: "OIL_TEST", description: "Well test oil rate", coveragePct: 88.4, freshnessMin: 1440, status: "healthy", source: "Synthetic test separator" },
  { tag: "WATER_CUT", description: "Water cut", coveragePct: 86.2, freshnessMin: 1440, status: "healthy", source: "Synthetic lab result" },
  { tag: "BGW02_WH_TEMP", description: "BGW-02 wellhead temperature", coveragePct: 44.1, freshnessMin: 2180, status: "stale", source: "Synthetic SCADA emulator" },
];

export interface ModelCard {
  name: string;
  purpose: string;
  kind: string;
  mae: string;
  drift: "stable" | "watch" | "drifting";
  lastFit: string;
  features: number;
}

export const MODELS: ModelCard[] = [
  { name: "CSS response surrogate", purpose: "Cycle oil, peak rate and SOR from steam design", kind: "Reduced-order physics + regression blend", mae: "6.1 bopd", drift: "stable", lastFit: addDays(DEMO_NOW, -12).toISOString(), features: 18 },
  { name: "SRP lift efficiency model", purpose: "Fillage and rod loading from set-points", kind: "Analytical pump model + correction", mae: "4.2 % fillage", drift: "watch", lastFit: addDays(DEMO_NOW, -6).toISOString(), features: 11 },
  { name: "Failure-risk classifier", purpose: "Rod / pump failure likelihood in 30 days", kind: "Gradient-boosted trees (synthetic labels)", mae: "AUC 0.81", drift: "stable", lastFit: addDays(DEMO_NOW, -19).toISOString(), features: 24 },
  { name: "Production forecaster", purpose: "P10/P50/P90 rate forecast", kind: "Decline curve + residual model", mae: "5.4 bopd", drift: "drifting", lastFit: addDays(DEMO_NOW, -3).toISOString(), features: 14 },
];

export interface Contribution {
  feature: string;
  contribution: number;
  direction: "up" | "down";
  note: string;
}

export function explainFillage(wellId: string): Contribution[] {
  const up = "up" as const;
  const down = "down" as const;
  const w = getWell(wellId) ?? heroWell();
  return [
    { feature: "Fluid level rise", contribution: round(pick(w.id + "e1", 18, 26, 1), 1), direction: up, note: "Annular level up 48 m over 9 days" },
    { feature: "Pump speed (SPM)", contribution: round(pick(w.id + "e2", 12, 20, 1), 1), direction: up, note: "Displacement exceeds inflow at 6.4 SPM" },
    { feature: "Free gas fraction", contribution: round(pick(w.id + "e3", 8, 15, 1), 1), direction: up, note: "GOR trend consistent with interference" },
    { feature: "Cycle day", contribution: round(pick(w.id + "e4", 5, 11, 1), 1), direction: up, note: "Late-cycle inflow decline" },
    { feature: "Stroke length", contribution: round(pick(w.id + "e5", 4, 9, 1), 1), direction: down, note: "Longer stroke improves fill per cycle" },
    { feature: "Wellhead temperature", contribution: round(pick(w.id + "e6", 2, 6, 1), 1), direction: down, note: "Residual heat aids mobility" },
  ].sort((a, b) => b.contribution - a.contribution);
}

export interface ReportDef {
  id: string;
  title: string;
  scope: string;
  period: string;
  sections: string[];
}

export const REPORTS: ReportDef[] = [
  {
    id: "RPT-CSS-CYCLE",
    title: "CSS cycle performance report",
    scope: "Single well — full cycle",
    period: "Latest completed cycle",
    sections: ["Cycle design vs actual", "Steam accounting", "Production response", "SOR and energy intensity", "Twin deviation analysis", "Recommendations for next cycle"],
  },
  {
    id: "RPT-SRP-HEALTH",
    title: "SRP health and integrity summary",
    scope: "All wells",
    period: "Rolling 30 days",
    sections: ["Runtime and downtime", "Fillage distribution", "Rod loading bands", "Predicted failures", "Maintenance backlog"],
  },
  {
    id: "RPT-FIELD-DAILY",
    title: "Field daily operations brief",
    scope: "Field — 12 wells",
    period: "Last 24 hours",
    sections: ["Production vs target", "Steam injected", "Alerts raised and closed", "Accepted recommendations", "Deferred production"],
  },
  {
    id: "RPT-OPT-CASE",
    title: "Optimisation business case",
    scope: "Field — modelled uplift",
    period: "Next 90 days",
    sections: ["Baseline vs optimised", "Uplift by well", "Steam and energy savings", "Assumptions and limitations", "Validation plan"],
  },
];

export function reportBody(report: ReportDef): string {
  const lines: string[] = [
    "WELLTWIN AI — DEMONSTRATION REPORT",
    "SYNTHETIC DATA. NOT FOR OPERATIONAL USE.",
    "",
    `Report:   ${report.title}`,
    `ID:       ${report.id}`,
    `Scope:    ${report.scope}`,
    `Period:   ${report.period}`,
    `Generated:${DEMO_NOW.toISOString()}`,
    "",
    "Problem statement 26120 — Digital Twin for Well-to-Surface Optimization of",
    "Cyclic Steam Stimulation (CSS) and Sucker Rod Pump (SRP) Operations for",
    "Heavy Oil Wells (Baghewala field context, Oil India Limited).",
    "",
    "NOTICE",
    "-------",
    "Every value in this report is generated by a deterministic synthetic data",
    "engine built for a Smart India Hackathon prototype. No live SCADA, historian",
    "or proprietary Oil India Limited data is used, accessed or represented.",
    "All modelled outcomes are illustrative. Independent engineering validation,",
    "field calibration and management of change are required before any of these",
    "set-points are considered for real operations.",
    "",
    "SECTIONS",
    "--------",
  ];
  report.sections.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  lines.push("", "FIELD SNAPSHOT (SYNTHETIC)", "--------------------------");
  WELLS.forEach((w) => {
    lines.push(
      `${w.id}  status=${w.status.padEnd(9)} oil=${String(w.oilRateBopd).padStart(6)} bopd  ` +
        `wc=${String(w.waterCutPct).padStart(5)}%  SOR=${w.sor}  fillage=${w.srp.fillagePct}%  risk=${w.riskScore}`,
    );
  });
  lines.push(
    "",
    "MODELLED OUTCOME SUMMARY",
    "------------------------",
    "Modelled field uplift range: 6-14% on oil rate at constant steam, with a",
    "10-18% reduction in steam-oil ratio on the wells flagged as steam-inefficient.",
    "These figures are outputs of a simplified surrogate model and are presented",
    "only to demonstrate the decision workflow.",
    "",
    "END OF DEMONSTRATION REPORT",
  );
  return lines.join("\n");
}

export interface TimelineEvent {
  at: string;
  label: string;
  detail: string;
  kind: "steam" | "soak" | "production" | "alert" | "action";
}

export function heroTimeline(): TimelineEvent[] {
  const w = heroWell();
  return [
    { at: addDays(DEMO_NOW, -0.3).toISOString(), label: "Recommendation issued", detail: "REC-2207 — rebalance SRP set-point", kind: "action" },
    { at: addDays(DEMO_NOW, -0.4).toISOString(), label: "Alert raised", detail: "ALM-1041 pump fillage decay", kind: "alert" },
    { at: addDays(DEMO_NOW, -9).toISOString(), label: "Fillage decay onset", detail: "Fillage 84% → 63% over 9 days", kind: "production" },
    { at: addDays(DEMO_NOW, -w.cycleDay).toISOString(), label: `Cycle ${w.cycleNumber} production start`, detail: "Well returned to pump after soak", kind: "production" },
    { at: addDays(DEMO_NOW, -w.cycleDay - 6).toISOString(), label: "Soak period", detail: "6-day soak completed", kind: "soak" },
    { at: addDays(DEMO_NOW, -w.cycleDay - 22).toISOString(), label: "Steam injection", detail: `${w.steamInjectedTonnes} t injected over 16 days`, kind: "steam" },
  ];
}

export function riskMatrix() {
  return WELLS.map((w) => ({
    id: w.id,
    likelihood: clamp(w.riskScore, 4, 96),
    impact: clamp(round(w.targetRateBopd / 1.4, 0), 8, 96),
    risk: w.risk,
    oil: w.oilRateBopd,
  }));
}
