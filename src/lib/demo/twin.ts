import { clamp, round } from "./rng";
import { getWell, heroWell, type Well } from "./wells";

/**
 * Physics-inspired but INTENTIONALLY SIMPLIFIED digital-twin surrogate.
 * It is a transparent, deterministic reduced-order model built for an SIH
 * prototype demonstration. It is NOT calibrated against field data and must not
 * be used for operational decisions without full engineering validation.
 */

export interface TwinInputs {
  steamTonnes: number;
  steamTempC: number;
  injectionRateTpd: number;
  soakDays: number;
  spm: number;
  strokeLengthIn: number;
  pumpDepthM: number;
  chokePct: number;
}

export interface TwinOutputs {
  peakOilRate: number;
  avgOilRate: number;
  cycleOilBbl: number;
  cycleDays: number;
  sor: number;
  waterCutPct: number;
  fillagePct: number;
  rodStressPct: number;
  energyGj: number;
  energyPerBbl: number;
  failureRiskPct: number;
  netValueLakh: number;
  heatEfficiencyPct: number;
  confidencePct: number;
  profile: { day: number; rate: number; temp: number }[];
  warnings: string[];
}

export function defaultInputs(wellId: string): TwinInputs {
  const w = getWell(wellId) ?? heroWell();
  return {
    steamTonnes: Math.round(w.steamInjectedTonnes / 10) * 10,
    steamTempC: 245,
    injectionRateTpd: 110,
    soakDays: 5,
    spm: w.srp.spm,
    strokeLengthIn: w.srp.strokeLengthIn,
    pumpDepthM: w.srp.pumpDepthM,
    chokePct: 68,
  };
}

/** Recommended operating point produced by the optimiser surrogate. */
export function optimisedInputs(wellId: string): TwinInputs {
  const base = defaultInputs(wellId);
  return {
    ...base,
    steamTonnes: Math.round(base.steamTonnes * 0.88),
    steamTempC: 252,
    injectionRateTpd: 128,
    soakDays: 7,
    spm: round(clamp(base.spm * 0.86, 3.5, 9), 1),
    strokeLengthIn: Math.min(120, base.strokeLengthIn + 12),
    pumpDepthM: base.pumpDepthM,
    chokePct: 74,
  };
}

const STEAM_ENTHALPY_GJ_PER_T = 2.75;
const OIL_PRICE_PER_BBL = 6200; // INR, illustrative
const STEAM_COST_PER_T = 1450; // INR, illustrative

export function simulate(wellId: string, inp: TwinInputs): TwinOutputs {
  const w: Well = getWell(wellId) ?? heroWell();

  // --- Heat delivery ---------------------------------------------------
  const tempFactor = clamp(0.62 + (inp.steamTempC - 200) / 150, 0.5, 1.18);
  const rateFactor = clamp(0.72 + inp.injectionRateTpd / 420, 0.6, 1.12);
  const heatGj = inp.steamTonnes * STEAM_ENTHALPY_GJ_PER_T * tempFactor;
  const heatEfficiency = clamp(
    58 + (inp.injectionRateTpd - 90) * 0.14 + (inp.steamTempC - 240) * 0.22 - w.depthM * 0.012,
    34,
    88,
  );

  // --- Soak: viscosity reduction with diminishing returns --------------
  const soakGain = 1 - Math.exp(-inp.soakDays / 3.4);
  const soakPenalty = Math.max(0, inp.soakDays - 9) * 0.035;
  const mobility = clamp(soakGain * 1.12 - soakPenalty, 0.2, 1.05);
  const viscRedPct = round(clamp(38 + mobility * 52, 30, 93), 1);

  // --- Reservoir response --------------------------------------------
  const sizeGain = Math.pow(inp.steamTonnes / 1200, 0.58);
  const peak = clamp(
    38 * sizeGain * tempFactor * rateFactor * mobility * (1 + w.apiGravity / 90) +
      w.oilRateBopd * 0.2,
    6,
    240,
  );
  const cycleDays = Math.round(
    clamp(62 + inp.steamTonnes * 0.032 + inp.soakDays * 1.6 - inp.injectionRateTpd * 0.07, 48, 210),
  );

  // --- Lift system (SRP) ---------------------------------------------
  // Effective displacement penalises speed super-linearly: fast stroking gives the
  // barrel less time to fill, which is the mechanism behind pump-off on heavy oil.
  const pumpDisplacement = Math.pow(inp.spm, 1.6) * inp.strokeLengthIn * 0.0431;
  const strokeBonus = 1 + (inp.strokeLengthIn - 100) * 0.0025;
  const inflow = peak * 1.0;
  const fillage = clamp((inflow / Math.max(pumpDisplacement, 1)) * 100 * strokeBonus, 22, 94);
  // Peak rod loading is dominated by stroking speed; a longer, slower stroke moves
  // the same fluid at a lower peak load, which is what the optimiser exploits.
  const rodStress = clamp(
    16 + inp.spm * 5.6 + inp.strokeLengthIn * 0.06 + inp.pumpDepthM * 0.014,
    24,
    99,
  );
  const liftEfficiency = clamp(fillage / 100, 0.24, 0.99);
  const avgRate = clamp(peak * 0.58 * (0.72 + liftEfficiency * 0.34), 3, 220);
  const cycleOil = avgRate * cycleDays;

  // --- Efficiency / economics ---------------------------------------
  const sor = round(clamp((inp.steamTonnes * 6.29) / Math.max(cycleOil, 1), 1.4, 12), 2);
  const energyPerBbl = round(clamp(heatGj / Math.max(cycleOil, 1), 0.4, 6), 2);
  const waterCut = round(
    clamp(w.waterCutPct + (inp.steamTonnes - 1200) * 0.004 + (fillage < 60 ? 3.4 : 0), 18, 95),
    1,
  );
  const failureRisk = round(
    clamp(
      (rodStress - 52) * 0.9 + (fillage < 62 ? (62 - fillage) * 0.85 : 0) + inp.spm * 1.6 - 4,
      2,
      96,
    ),
    0,
  );
  const revenue = (cycleOil * OIL_PRICE_PER_BBL) / 1e5;
  const cost = (inp.steamTonnes * STEAM_COST_PER_T) / 1e5;
  const netValue = round(revenue - cost - failureRisk * 0.11, 1);
  const confidence = round(
    clamp(
      86 -
        Math.abs(inp.steamTempC - 248) * 0.16 -
        Math.abs(inp.soakDays - 6) * 1.3 -
        Math.abs(inp.spm - 6) * 1.8,
      46,
      92,
    ),
    0,
  );

  // --- Cycle profile ---------------------------------------------------
  const profile = Array.from({ length: 24 }, (_, i) => {
    const day = Math.round((i / 23) * cycleDays);
    const ramp = day < inp.soakDays ? day / Math.max(inp.soakDays, 1) : 1;
    const rate = clamp(peak * ramp * Math.exp(-0.011 * Math.max(day - inp.soakDays, 0)), 0, 260);
    const temp = clamp(
      inp.steamTempC * Math.exp(-0.014 * day) + w.reservoirTempC * (1 - Math.exp(-0.014 * day)),
      w.reservoirTempC,
      inp.steamTempC,
    );
    return { day, rate: round(rate, 1), temp: round(temp, 1) };
  });

  const warnings: string[] = [];
  if (fillage < 62) warnings.push("Pump fillage below 62% — incomplete pump fill / gas interference risk.");
  if (rodStress > 82) warnings.push("Rod stress in upper band — accelerated rod-string fatigue.");
  if (sor > 5.5) warnings.push("Steam-oil ratio above 5.5 — steam efficiency is poor at this setting.");
  if (inp.soakDays > 10) warnings.push("Extended soak gives diminishing mobility gain and defers production.");
  if (inp.steamTempC > 270) warnings.push("Steam temperature beyond assumed casing/cement design envelope.");
  if (inp.injectionRateTpd > 180) warnings.push("High injection rate may cause thief-zone and override losses.");

  return {
    peakOilRate: round(peak, 1),
    avgOilRate: round(avgRate, 1),
    cycleOilBbl: Math.round(cycleOil),
    cycleDays,
    sor,
    waterCutPct: waterCut,
    fillagePct: round(fillage, 0),
    rodStressPct: round(rodStress, 0),
    energyGj: Math.round(heatGj),
    energyPerBbl,
    failureRiskPct: failureRisk,
    netValueLakh: netValue,
    heatEfficiencyPct: round(heatEfficiency, 0),
    confidencePct: confidence,
    profile,
    warnings: warnings.length ? warnings : [`Viscosity reduction modelled at ${viscRedPct}% at soak exit.`],
  };
}

export interface Scenario {
  id: string;
  name: string;
  inputs: TwinInputs;
  outputs: TwinOutputs;
}

export function makeScenario(id: string, name: string, wellId: string, inputs: TwinInputs): Scenario {
  return { id, name, inputs, outputs: simulate(wellId, inputs) };
}

export function baselineScenarios(wellId: string): Scenario[] {
  const base = defaultInputs(wellId);
  return [
    makeScenario("baseline", "Baseline — current practice", wellId, base),
    makeScenario("optimised", "Twin-optimised set-point", wellId, optimisedInputs(wellId)),
    makeScenario("lowsteam", "Steam-constrained (-25%)", wellId, {
      ...base,
      steamTonnes: Math.round(base.steamTonnes * 0.75),
      soakDays: 6,
    }),
  ];
}

/** Sensitivity sweep of one input against a chosen objective. */
export function sweep(
  wellId: string,
  base: TwinInputs,
  key: keyof TwinInputs,
  from: number,
  to: number,
  steps = 12,
): { x: number; oil: number; sor: number; net: number; risk: number }[] {
  return Array.from({ length: steps }, (_, i) => {
    const x = round(from + ((to - from) * i) / (steps - 1), 1);
    const o = simulate(wellId, { ...base, [key]: x });
    return { x, oil: o.avgOilRate, sor: o.sor, net: o.netValueLakh, risk: o.failureRiskPct };
  });
}
