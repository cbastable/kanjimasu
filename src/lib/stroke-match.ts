import { distance, flattenPath, pathLength, resample, type Point } from './geometry.ts';

/** All coordinates are in KanjiVG's 109 x 109 box. */
export const BOX = 109;
const N = 24;

export type Mistake = 'backward' | 'order' | 'short' | 'long' | 'place' | 'shape';
export type Verdict = { ok: true } | { ok: false; mistake: Mistake; strokeIndex?: number };

export interface Reference { points: Point[]; length: number }

export function prepare(paths: readonly string[]): Reference[] {
  return paths.map((d) => {
    const flat = flattenPath(d);
    return { points: resample(flat, N), length: pathLength(flat) };
  });
}

interface Fit { mean: number; ends: number; shape: number; turn: number; cost: number }

function compare(drawn: readonly Point[], ref: Reference): Fit {
  let mean = 0, mx = 0, my = 0;
  for (let i = 0; i < N; i++) {
    const a = drawn[i]!, b = ref.points[i]!;
    mean += distance(a, b) / N;
    mx += (a[0] - b[0]) / N;
    my += (a[1] - b[1]) / N;
  }
  let shape = 0, turn = 0, weight = 0;
  for (let i = 0; i < N; i++) {
    const a = drawn[i]!, b = ref.points[i]!;
    shape += Math.hypot(a[0] - b[0] - mx, a[1] - b[1] - my) / N;
  }
  // Direction over a wide window, so a shaky finger does not dominate.
  for (let i = 4; i < N; i++) {
    const a0 = drawn[i - 4]!, a1 = drawn[i]!, b0 = ref.points[i - 4]!, b1 = ref.points[i]!;
    const ax = a1[0] - a0[0], ay = a1[1] - a0[1], bx = b1[0] - b0[0], by = b1[1] - b0[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la && lb) { turn += (ax * bx + ay * by) / (la * lb); weight++; }
  }
  turn = weight ? turn / weight : 1;
  const ends = Math.max(distance(drawn[0]!, ref.points[0]!), distance(drawn[N - 1]!, ref.points[N - 1]!));
  return { mean, ends, shape, turn, cost: mean + ends * 0.35 + (1 - turn) * 12 };
}

/** Short strokes (dots) need more slack relative to their size. */
const reach = (length: number) => Math.min(20, 11 + length * 0.1);

function fits(f: Fit, ref: Reference, drawnLength: number): boolean {
  const limit = reach(ref.length);
  return f.mean <= limit && f.ends <= limit * 1.6
    && f.turn >= (ref.length < 18 ? 0.3 : 0.6)
    && drawnLength >= ref.length * 0.5 && drawnLength <= ref.length * 1.7 + 8;
}

/** Judge one drawn stroke against stroke `expected` of the character. */
export function judge(raw: readonly Point[], refs: readonly Reference[], expected: number): Verdict {
  const ref = refs[expected];
  if (!ref || raw.length === 0) return { ok: false, mistake: 'shape' };
  const length = pathLength(raw);
  const drawn = resample(raw, N);
  const fit = compare(drawn, ref);

  // A later stroke that fits clearly better means the order is wrong.
  let better = -1, bestCost = fit.cost;
  for (let i = expected + 1; i < refs.length; i++) {
    const other = compare(drawn, refs[i]!);
    if (fits(other, refs[i]!, length) && other.cost < bestCost) { better = i; bestCost = other.cost; }
  }
  const good = fits(fit, ref, length);
  if (better >= 0 && (!good || bestCost < fit.cost * 0.6 - 1)) {
    return { ok: false, mistake: 'order', strokeIndex: better };
  }
  if (good) return { ok: true };

  const backward = compare([...drawn].reverse(), ref);
  if (fits(backward, ref, length) && backward.turn > fit.turn) return { ok: false, mistake: 'backward' };
  if (fit.turn >= 0.6 && fit.mean <= reach(ref.length) * 1.8) {
    if (length < ref.length * 0.65) return { ok: false, mistake: 'short' };
    if (length > ref.length * 1.45 + 6) return { ok: false, mistake: 'long' };
  }
  if (fit.shape <= 9 && fit.turn >= 0.6) return { ok: false, mistake: 'place' };
  return { ok: false, mistake: 'shape' };
}
