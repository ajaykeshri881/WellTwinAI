/**
 * Deterministic pseudo-random helpers.
 * Every number in this prototype derives from a fixed seed so that the demo is
 * byte-identical on every machine, reload and judge walkthrough.
 */

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — small, fast, fully deterministic. */
export function rng(seed: number | string) {
  let a = typeof seed === "string" ? hashString(seed) : seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic value in [min,max] from a stable key. */
export function pick(key: string, min: number, max: number, decimals = 2): number {
  const v = min + rng(key)() * (max - min);
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}

export function pickOne<T>(key: string, items: readonly T[]): T {
  return items[Math.floor(rng(key)() * items.length) % items.length]!;
}

/** Smooth deterministic noise band, useful for telemetry traces. */
export function noise(key: string, i: number, amp = 1): number {
  const a = rng(`${key}:${i}`)();
  const b = rng(`${key}:${i + 1}`)();
  const c = rng(`${key}:${i + 2}`)();
  return ((a + b + c) / 3 - 0.5) * 2 * amp;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function round(v: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}
