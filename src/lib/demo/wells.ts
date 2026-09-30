import { clamp, noise, pick, pickOne, rng, round } from "./rng";
import { DEMO_NOW, addDays } from "./formats";

/**
 * SYNTHETIC DATA ONLY.
 * The 12 wells below are fabricated for the WellTwin AI prototype. They are
 * loosely themed on published characteristics of heavy-oil CSS operations but
 * contain no Oil India Limited / Baghewala field data of any kind.
 */

export type WellStatus = "producing" | "steaming" | "soaking" | "down" | "workover";
export type RiskBand = "low" | "medium" | "high";

export interface Well {
  id: string;
  pad: string;
  status: WellStatus;
  /** Normalised grid coordinates (0-100) for the field layout view. */
  x: number;
  y: number;
  depthM: number;
  apiGravity: number;
  reservoirTempC: number;
  viscosityCp: number;
  oilRateBopd: number;
  targetRateBopd: number;
  waterCutPct: number;
  gorScfStb: number;
  wellheadTempC: number;
  wellheadPressureBar: number;
  cycleNumber: number;
  cycleDay: number;
  cycleLengthDays: number;
  steamInjectedTonnes: number;
  cumSteamTonnes: number;
  cumOilBbl: number;
  sor: number;
  srp: {
    spm: number;
    strokeLengthIn: number;
    pumpDepthM: number;
    fillagePct: number;
    motorLoadPct: number;
    fluidLevelM: number;
    runtimePct: number;
    rodStressPct: number;
    lastFailureDays: number;
  };
  healthScore: number;
  riskScore: number;
  risk: RiskBand;
  lastSteamDate: string;
  nextCssDueDays: number;
  uplift: number;
}

const STATUS_ORDER: WellStatus[] = [
  "producing",
  "steaming",
  "soaking",
  "producing",
  "producing",
  "down",
  "producing",
  "producing",
  "workover",
  "producing",
  "soaking",
  "producing",
];

const PADS = ["Pad A", "Pad B", "Pad C", "Pad D"];

function bandOf(risk: number): RiskBand {
  if (risk >= 66) return "high";
  if (risk >= 38) return "medium";
  return "low";
}

function buildWell(index: number): Well {
  const n = index + 1;
  const id = `BGW-${String(n).padStart(2, "0")}`;
  const k = (suffix: string) => `${id}:${suffix}`;
  const hero = id === "BGW-08";
  const status = STATUS_ORDER[index]!;

  const cycleNumber = Math.round(pick(k("cyc"), 3, 9, 0));
  const cycleLengthDays = Math.round(pick(k("clen"), 96, 168, 0));
  const cycleDay = Math.round(pick(k("cday"), 4, cycleLengthDays - 6, 0));

  const baseRate = pick(k("rate"), 28, 96, 1);
  const oilRateBopd =
    status === "down" || status === "workover"
      ? 0
      : status === "steaming" || status === "soaking"
        ? round(baseRate * 0.12, 1)
        : round(baseRate * (1.18 - cycleDay / (cycleLengthDays * 1.9)), 1);

  const waterCutPct = round(clamp(pick(k("wc"), 38, 82, 1) + cycleDay * 0.06, 20, 94), 1);
  const steamInjectedTonnes = Math.round(pick(k("steam"), 780, 2100, 0));
  const cumSteamTonnes = Math.round(steamInjectedTonnes * cycleNumber * pick(k("cs"), 0.85, 1.1, 2));
  const cumOilBbl = Math.round(cumSteamTonnes / pick(k("sorb"), 3.2, 6.4, 2) * 6.29);
  const sor = round(pick(k("sor"), 3.1, 6.2, 2), 2);

  // Hero well carries a deliberately diagnosable lift fault: fillage decayed
  // 84% -> 63% over 9 days while the pump keeps running fast.
  const fillagePct = hero ? 63 : round(pick(k("fill"), 52, 94, 0), 0);
  const rodStressPct = hero ? 74 : round(pick(k("rod"), 41, 88, 0), 0);
  const riskRaw =
    (100 - fillagePct) * 0.42 +
    rodStressPct * 0.36 +
    (sor - 3) * 6 +
    (status === "down" ? 28 : status === "workover" ? 18 : 0);
  const riskScore = Math.round(clamp(hero ? 61 : riskRaw, 6, 96));
  const healthScore = Math.round(clamp(100 - riskScore * 0.78 - noise(k("h"), 3, 6), 12, 98));

  return {
    id,
    pad: PADS[index % PADS.length]!,
    status,
    x: round(12 + ((index * 27) % 76) + noise(k("x"), 1, 4), 1),
    y: round(14 + ((index * 41) % 70) + noise(k("y"), 2, 4), 1),
    depthM: Math.round(pick(k("depth"), 620, 980, 0)),
    apiGravity: round(pick(k("api"), 11.4, 15.8, 1), 1),
    reservoirTempC: Math.round(pick(k("rt"), 38, 52, 0)),
    viscosityCp: Math.round(pick(k("visc"), 1800, 9400, 0)),
    oilRateBopd,
    targetRateBopd: round(baseRate * 1.24, 1),
    waterCutPct,
    gorScfStb: Math.round(pick(k("gor"), 40, 190, 0)),
    wellheadTempC: Math.round(
      status === "steaming" ? pick(k("wht"), 188, 232, 0) : pick(k("wht2"), 52, 96, 0),
    ),
    wellheadPressureBar: round(pick(k("whp"), 6.2, 21.4, 1), 1),
    cycleNumber,
    cycleDay,
    cycleLengthDays,
    steamInjectedTonnes,
    cumSteamTonnes,
    cumOilBbl,
    sor,
    srp: {
      spm: hero ? 6.4 : round(pick(k("spm"), 4.2, 8.6, 1), 1),
      strokeLengthIn: hero ? 108 : Math.round(pick(k("stroke"), 54, 120, 0)),
      pumpDepthM: Math.round(pick(k("pd"), 480, 820, 0)),
      fillagePct,
      motorLoadPct: Math.round(pick(k("ml"), 46, 92, 0)),
      fluidLevelM: Math.round(pick(k("fl"), 120, 480, 0)),
      runtimePct: round(status === "down" ? 0 : pick(k("rtm"), 78.5, 99.4, 1), 1),
      rodStressPct,
      lastFailureDays: Math.round(pick(k("lf"), 40, 640, 0)),
    },
    healthScore,
    riskScore,
    risk: bandOf(riskScore),
    lastSteamDate: addDays(DEMO_NOW, -cycleDay).toISOString(),
    nextCssDueDays: cycleLengthDays - cycleDay,
    uplift: round(pick(k("up"), 3.4, 18.6, 1), 1),
  };
}

export const WELLS: Well[] = Array.from({ length: 12 }, (_, i) => buildWell(i));

export const HERO_WELL_ID = "BGW-08";

export function getWell(id: string): Well | undefined {
  return WELLS.find((w) => w.id.toLowerCase() === id.toLowerCase());
}

export function heroWell(): Well {
  return getWell(HERO_WELL_ID)!;
}

export const STATUS_LABEL: Record<WellStatus, string> = {
  producing: "Producing",
  steaming: "Steam injection",
  soaking: "Soak",
  down: "Down",
  workover: "Workover",
};

export interface FieldKpis {
  wells: number;
  online: number;
  oilRate: number;
  targetRate: number;
  avgWaterCut: number;
  steamToday: number;
  fieldSor: number;
  openAlerts: number;
  highRisk: number;
  modelledUplift: number;
  energyPerBbl: number;
  runtime: number;
}

export function fieldKpis(): FieldKpis {
  const online = WELLS.filter((w) => w.status === "producing").length;
  const oilRate = WELLS.reduce((s, w) => s + w.oilRateBopd, 0);
  const targetRate = WELLS.reduce((s, w) => s + w.targetRateBopd, 0);
  return {
    wells: WELLS.length,
    online,
    oilRate: round(oilRate, 0),
    targetRate: round(targetRate, 0),
    avgWaterCut: round(WELLS.reduce((s, w) => s + w.waterCutPct, 0) / WELLS.length, 1),
    steamToday: Math.round(
      WELLS.filter((w) => w.status === "steaming").reduce((s, w) => s + w.steamInjectedTonnes / 21, 0),
    ),
    fieldSor: round(WELLS.reduce((s, w) => s + w.sor, 0) / WELLS.length, 2),
    openAlerts: 9,
    highRisk: WELLS.filter((w) => w.risk === "high").length,
    modelledUplift: round(WELLS.reduce((s, w) => s + w.uplift, 0) / WELLS.length, 1),
    energyPerBbl: round(pick("field:energy", 1.42, 1.44, 2), 2),
    runtime: round(WELLS.reduce((s, w) => s + w.srp.runtimePct, 0) / WELLS.length, 1),
  };
}

/** Deterministic daily telemetry trace for a well/channel. */
export function series(
  wellId: string,
  channel: "oil" | "water" | "steam" | "fillage" | "load" | "temp" | "sor",
  days = 60,
): { day: string; value: number }[] {
  const w = getWell(wellId) ?? heroWell();
  const out: { day: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const t = days - i;
    const day = addDays(DEMO_NOW, -i).toISOString().slice(5, 10);
    let value: number;
    switch (channel) {
      case "oil":
        value = clamp(
          w.oilRateBopd * (1.34 - t / (days * 2.2)) + noise(`${w.id}:oil`, t, 4.5),
          1,
          260,
        );
        break;
      case "water":
        value = clamp(w.waterCutPct - 6 + t * 0.09 + noise(`${w.id}:wc`, t, 1.6), 10, 96);
        break;
      case "steam":
        value = clamp(
          (t % w.cycleLengthDays < 18 ? 96 : 4) + noise(`${w.id}:st`, t, 9),
          0,
          140,
        );
        break;
      case "fillage":
        value = clamp(w.srp.fillagePct + noise(`${w.id}:fi`, t, 5) - t * 0.05, 30, 100);
        break;
      case "load":
        value = clamp(w.srp.motorLoadPct + noise(`${w.id}:lo`, t, 4.5), 20, 100);
        break;
      case "temp":
        value = clamp(w.wellheadTempC + noise(`${w.id}:te`, t, 6), 30, 250);
        break;
      case "sor":
        value = clamp(w.sor + noise(`${w.id}:so`, t, 0.5), 1.5, 9);
        break;
    }
    out.push({ day, value: round(value, 2) });
  }
  return out;
}

/** Forward forecast with P10/P50/P90 band. */
export function forecast(
  wellId: string,
  days = 30,
): { day: string; p10: number; p50: number; p90: number }[] {
  const w = getWell(wellId) ?? heroWell();
  const base = Math.max(w.oilRateBopd, 12);
  const r = rng(`${w.id}:fc`);
  return Array.from({ length: days }, (_, i) => {
    const decline = base * Math.exp(-0.0082 * (i + 1));
    const spread = 2.4 + i * 0.22 + r() * 1.4;
    return {
      day: addDays(DEMO_NOW, i + 1).toISOString().slice(5, 10),
      p50: round(decline, 1),
      p10: round(decline - spread, 1),
      p90: round(decline + spread, 1),
    };
  });
}

export const PAD_LIST = PADS;
export const STATUS_LIST: WellStatus[] = ["producing", "steaming", "soaking", "down", "workover"];
export const RISK_LIST: RiskBand[] = ["low", "medium", "high"];

export function pickWellStatusFilterOptions() {
  return STATUS_LIST.map((s) => ({ value: s, label: STATUS_LABEL[s] }));
}

export function cycleHistory(wellId: string) {
  const w = getWell(wellId) ?? heroWell();
  return Array.from({ length: w.cycleNumber }, (_, i) => {
    const c = i + 1;
    const k = `${w.id}:cycle:${c}`;
    const steam = Math.round(pick(k + "st", 720, 2200, 0));
    const oil = Math.round(pick(k + "oil", 3200, 11800, 0));
    return {
      cycle: c,
      startDate: addDays(DEMO_NOW, -(w.cycleNumber - i) * w.cycleLengthDays - w.cycleDay).toISOString(),
      soakDays: Math.round(pick(k + "soak", 3, 9, 0)),
      injectionDays: Math.round(pick(k + "inj", 10, 21, 0)),
      steamTonnes: steam,
      oilBbl: oil,
      sor: round((steam / oil) * 6.29, 2),
      peakRate: round(pick(k + "pk", 42, 138, 1), 1),
      energyGj: Math.round(steam * 2.75),
      outcome: pickOne(k + "out", ["Above plan", "On plan", "Below plan"] as const),
    };
  }).reverse();
}

export function pickOneOf<T>(key: string, items: readonly T[]) {
  return pickOne(key, items);
}
