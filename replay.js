import { policy } from "./driver.js";
export const scenes = [
  ["Forest straight", 12, 15],
  ["Gravel hairpin", 691, 13],
  ["Crest", 3150, 16],
  ["Dust slide", 2348, 14],
];
export const hz = 120,
  end = 60 * hz;
export function driveTick(car, i, prepared = false) {
  const section = Math.floor(i / 1800),
    local = i % 1800;
  if (!local && (!prepared || i)) {
    const [, s, v] = scenes[section];
    car.reset(s, 0, 0, v);
  }
  const input = policy(car, 2.8, 6);
  if (section === 3 && local >= 653 && local < 700) input.slide = 1;
  car.step(1 / hz, input);
}

export const benchmarkID = "FALKE-01";
export function stats(gaps) {
  const sorted = gaps.slice().sort((a, b) => a - b),
    n = gaps.length;
  const quantile = (p) => sorted[Math.ceil(n * p) - 1] || 0;
  const duration = gaps.reduce((a, b) => a + b, 0);
  return {
    frames: n,
    seconds: duration / 1000,
    fps: duration ? (n * 1000) / duration : 0,
    median: quantile(0.5),
    p95: quantile(0.95),
    p99: quantile(0.99),
    overBudget: gaps.filter((t) => t > 17).length,
    over25: gaps.filter((t) => t > 25).length,
  };
}

// Round down to completed steps, allowing sub-nanosecond RAF rounding.
export const ticksAt = (ms) =>
  Math.min(end, Math.floor((ms * hz) / 1000 + 1e-7));
export const validGap = (ms) => Number.isFinite(ms) && ms >= 0 && ms <= 2000;
