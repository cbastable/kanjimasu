/**
 * Study progress, kept on this device. Each record is keyed by skill and kanji and carries
 * its own timestamp, so two devices' records can be merged when accounts arrive.
 */
export type Skill = 'read' | 'write';
export interface Progress { box: number; due: number; updated: number }
export type Store = Record<string, Progress>;

const KEY = 'kanjimasu.progress.v1';
const DAY = 86_400_000;
const INTERVALS = [0, 1, 3, 7, 16, 35, 90];

export const recordKey = (skill: Skill, char: string) => `${skill}:${char}`;

export function grade(previous: Progress | undefined, right: boolean, now: number): Progress {
  const box = right ? Math.min((previous?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { box, due: now + INTERVALS[box]! * DAY, updated: now };
}

export function merge(a: Store, b: Store): Store {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.updated > out[k].updated) out[k] = v;
  return out;
}

/** Due first, then never seen, then whatever comes due soonest. */
export function queue(chars: readonly string[], skill: Skill, store: Store, now: number): string[] {
  const rank = (c: string) => {
    const p = store[recordKey(skill, c)];
    return !p ? now : p.due <= now ? p.due - 1 : p.due + 1;
  };
  return chars.map((c, i) => ({ c, i, r: rank(c) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.c);
}

export function load(): Store {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store; } catch { return {}; }
}

export function record(skill: Skill, char: string, right: boolean): void {
  const store = load();
  const key = recordKey(skill, char);
  store[key] = grade(store[key], right, Date.now());
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage blocked: study still works */ }
}
