export type Point = readonly [number, number];

/** Flatten an SVG path (the M/C/S/L/H/V/Z subset KanjiVG uses) to a polyline. */
export function flattenPath(d: string, steps = 12): Point[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) ?? [];
  const out: Point[] = [];
  let i = 0;
  let cmd = '';
  let x = 0, y = 0, startX = 0, startY = 0;
  let ctrlX = 0, ctrlY = 0, prevCubic = false;
  const num = () => {
    const n = Number(tokens[i++]);
    if (!Number.isFinite(n)) throw new Error(`Bad path: ${d}`);
    return n;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i]!)) cmd = tokens[i++]!;
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0, by = rel ? y : 0;
    let cubic = false;
    switch (cmd.toUpperCase()) {
      case 'M':
        x = bx + num(); y = by + num();
        startX = x; startY = y;
        out.push([x, y]);
        cmd = rel ? 'l' : 'L';
        break;
      case 'L': x = bx + num(); y = by + num(); out.push([x, y]); break;
      case 'H': x = bx + num(); out.push([x, y]); break;
      case 'V': y = by + num(); out.push([x, y]); break;
      case 'Z': x = startX; y = startY; out.push([x, y]); break;
      case 'C':
      case 'S': {
        let x1 = x, y1 = y;
        if (cmd.toUpperCase() === 'C') { x1 = bx + num(); y1 = by + num(); }
        else if (prevCubic) { x1 = 2 * x - ctrlX; y1 = 2 * y - ctrlY; }
        const x2 = bx + num(), y2 = by + num(), ex = bx + num(), ey = by + num();
        for (let s = 1; s <= steps; s++) {
          const t = s / steps, u = 1 - t;
          out.push([
            u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex,
            u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey,
          ]);
        }
        ctrlX = x2; ctrlY = y2; x = ex; y = ey;
        cubic = true;
        break;
      }
      default: throw new Error(`Unsupported path command ${cmd}`);
    }
    prevCubic = cubic;
  }
  return out;
}

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function pathLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1]!, points[i]!);
  return total;
}

/** `count` points evenly spaced along the polyline. */
export function resample(points: readonly Point[], count: number): Point[] {
  if (!points.length) return [];
  const total = pathLength(points);
  if (total === 0) return Array.from({ length: count }, () => points[0]!);
  const out: Point[] = [];
  let seg = 1, walked = 0;
  for (let n = 0; n < count; n++) {
    const target = (total * n) / (count - 1);
    while (seg < points.length - 1 && walked + distance(points[seg - 1]!, points[seg]!) < target) {
      walked += distance(points[seg - 1]!, points[seg]!);
      seg++;
    }
    const a = points[seg - 1]!, b = points[seg]!;
    const len = distance(a, b);
    const t = len ? Math.min(1, (target - walked) / len) : 0;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}
