import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { flattenPath, resample, type Point } from '../src/lib/geometry.ts';
import { normalizeReading } from '../src/lib/kana.ts';
import { Lexicon } from '../src/lib/lexicon.ts';
import { grade, merge, queue } from '../src/lib/progress.ts';
import { judge, prepare } from '../src/lib/stroke-match.ts';
import { LEVELS } from '../src/lib/types.ts';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const lex = new Lexicon(read('kanji.json'), read('words.json'));
const strokes: Record<string, string[]> = Object.assign({}, ...LEVELS.map((l) => read(`strokes-${l}.json`)));
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A shaky, shifted, slightly resized copy of the stroke, as a finger would draw it. */
function finger(d: string, random: () => number): Point[] {
  const dx = (random() - 0.5) * 8, dy = (random() - 0.5) * 8, scale = 0.94 + random() * 0.12;
  return resample(flattenPath(d), 30).map(([x, y]) => [
    54.5 + (x - 54.5) * scale + dx + (random() - 0.5) * 1.5,
    54.5 + (y - 54.5) * scale + dy + (random() - 0.5) * 1.5,
  ]);
}

describe('stroke matching over every kanji', () => {
  test('accepts exact and finger-drawn strokes', () => {
    const random = seeded(7);
    let total = 0, exactMiss = 0, fingerMiss = 0;
    for (const paths of Object.values(strokes)) {
      const refs = prepare(paths);
      paths.forEach((d, i) => {
        total++;
        if (!judge(flattenPath(d), refs, i).ok) exactMiss++;
        if (!judge(finger(d, random), refs, i).ok) fingerMiss++;
      });
    }
    console.log({ total, exactMiss, fingerMiss });
    expect(exactMiss).toBe(0);
    expect(fingerMiss / total).toBeLessThan(0.02);
  });

  test('rejects backward strokes', () => {
    let total = 0, accepted = 0;
    for (const paths of Object.values(strokes)) {
      const refs = prepare(paths);
      paths.forEach((d, i) => { total++; if (judge(flattenPath(d).reverse(), refs, i).ok) accepted++; });
    }
    console.log({ total, accepted });
    expect(accepted / total).toBeLessThan(0.005);
  });

  test('rejects the next stroke drawn too early', () => {
    let total = 0, accepted = 0;
    for (const paths of Object.values(strokes)) {
      const refs = prepare(paths);
      for (let i = 0; i + 1 < paths.length; i++) { total++; if (judge(flattenPath(paths[i + 1]!), refs, i).ok) accepted++; }
    }
    console.log({ total, accepted });
    expect(accepted / total).toBeLessThan(0.01);
  });
});

test('names the mistake', () => {
  const refs = prepare(strokes['十']!);
  const [across, down] = strokes['十']!.map((d) => flattenPath(d)) as [Point[], Point[]];
  expect(judge([...across].reverse(), refs, 0)).toEqual({ ok: false, mistake: 'backward' });
  expect(judge(down, refs, 0)).toEqual({ ok: false, mistake: 'order', strokeIndex: 1 });
  expect(judge(resample(across, 30).slice(0, 12), refs, 0)).toEqual({ ok: false, mistake: 'short' });
  expect(judge(across.map(([x, y]) => [x, y - 35]), refs, 0)).toEqual({ ok: false, mistake: 'place' });
  expect(judge([[50, 50]], refs, 0).ok).toBe(false);
});

test('flattens relative, smooth and repeated segments', () => {
  expect(flattenPath('M1,2l3,4 1-1z')).toEqual([[1, 2], [4, 6], [5, 5], [1, 2]]);
  expect(flattenPath('M0,0c0,0,10,0,10,0s10,0,10,0').at(-1)).toEqual([20, 0]);
});

test('readings from romaji, katakana and okurigana', () => {
  for (const [a, b] of [['gakkou', 'がっこう'], ['shi', 'し'], ['ジュウ', 'じゅう'], ['konna', 'こんな'], ['shin', 'しん'],
    ['matcha', 'まっちゃ'], ['まな.ぶ', 'まなぶ'], ["kin'en", 'きんえん'], ['onna', 'おんな']] as const) {
    expect(normalizeReading(a)).toBe(b);
  }
});

test('dictionary covers every listed kanji', () => {
  for (const level of LEVELS) {
    const listed = readFileSync(new URL(`../data/legacy/${level}-kanji.txt`, import.meta.url), 'utf8').split(/\s+/).filter(Boolean);
    expect(lex.levels.get(level)!.map((k) => k.char).sort()).toEqual([...new Set(listed.map((c) => c.normalize('NFC')))].sort());
  }
  for (const k of lex.kanji.values()) {
    expect(strokes[k.char]?.length, k.char).toBeGreaterThan(0);
    expect(k.on.length + k.kun.length, k.char).toBeGreaterThan(0);
  }
});

test('puzzles have one right choice at every level', () => {
  const random = seeded(3);
  for (const level of LEVELS) for (let n = 0; n < 25; n++) {
    const c = lex.cross(level, random)!;
    expect(c, level).toBeDefined();
    expect(new Set(c.choices).size).toBe(6);
    const fits = c.choices.filter((x) => lex.words.has(c.clues[0] + x) && lex.words.has(c.clues[1] + x)
      && lex.words.has(x + c.clues[2]) && lex.words.has(x + c.clues[3]));
    expect(fits).toEqual([c.answer]);
  }
});

test('progress schedules and merges', () => {
  const now = 1_000_000_000_000;
  const once = grade(undefined, true, now);
  expect(once).toEqual({ box: 1, due: now + 86_400_000, updated: now });
  expect(grade(once, false, now).box).toBe(0);
  expect(merge({ a: once }, { a: { ...once, box: 5, updated: now + 1 } }).a!.box).toBe(5);
  expect(queue(['later', 'new', 'due'], 'read', { 'read:later': once, 'read:due': { box: 0, due: now - 5, updated: 0 } }, now))
    .toEqual(['due', 'new', 'later']);
});
