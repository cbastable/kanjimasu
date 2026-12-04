import { LEVELS, type Kanji, type KanjiRow, type Level, type Word, type WordRow } from './types.ts';

export class Lexicon {
  readonly kanji = new Map<string, Kanji>();
  readonly levels = new Map<Level, Kanji[]>();
  readonly words = new Map<string, Word>();
  private readonly byKanji = new Map<string, Word[]>();

  constructor(kanji: Record<Level, KanjiRow[]>, words: WordRow[]) {
    for (const level of LEVELS) {
      const list = kanji[level].map(([char, on, kun, meanings, parts]) => ({ char, on, kun, meanings, parts, level }));
      this.levels.set(level, list);
      for (const k of list) this.kanji.set(k.char, k);
    }
    for (const [text, reading, meaning, l, c] of words) {
      const word: Word = { text, reading, meaning, level: LEVELS[l]!, common: !!c };
      this.words.set(text, word);
      for (const ch of new Set(text)) {
        const list = this.byKanji.get(ch);
        if (list) list.push(word); else this.byKanji.set(ch, [word]);
      }
    }
  }

  /** Words containing the kanji: common first, then easiest level (the build's order). */
  wordsWith(char: string): Word[] { return this.byKanji.get(char) ?? []; }

  /** Kanji sharing the most components, for telling look-alikes apart. */
  lookAlikes(char: string, count = 6): Kanji[] {
    const self = this.kanji.get(char);
    if (!self) return [];
    const mine = new Set(self.parts);
    const scored: [number, Kanji][] = [];
    for (const k of this.kanji.values()) {
      if (k === self) continue;
      const theirs = new Set(k.parts);
      let shared = 0;
      for (const p of theirs) if (mine.has(p)) shared++;
      const score = shared / (mine.size + theirs.size - shared);
      if (shared >= 2 && score >= 0.5) scored.push([score + (LEVELS.length - LEVELS.indexOf(k.level)) / 1000, k]);
    }
    return scored.sort((a, b) => b[0] - a[0]).slice(0, count).map((s) => s[1]);
  }

  /** 和同開珎: four kanji around a hole. Two lead into the answer, two follow it. */
  cross(level: Level, random: () => number = Math.random): Cross | undefined {
    const max = LEVELS.indexOf(level);
    const usable = (w: Word) => w.common && [...w.text].length === 2 && LEVELS.indexOf(w.level) <= max;
    const pool = this.levels.get(level)!;
    const start = Math.floor(random() * pool.length);
    for (let n = 0; n < pool.length; n++) {
      const answer = pool[(start + n) % pool.length]!.char;
      const into: Word[] = [], out: Word[] = [];
      for (const w of this.wordsWith(answer)) {
        if (!usable(w)) continue;
        const [a, b] = [...w.text];
        if (a === b) continue;
        (b === answer ? into : out).push(w);
      }
      if (into.length < 2 || out.length < 2) continue;
      const words = [...pick(into, 2, random), ...pick(out, 2, random)] as [Word, Word, Word, Word];
      const clues = words.map((w) => [...w.text].find((c) => c !== answer)!) as [string, string, string, string];
      if (new Set(clues).size < 4) continue;
      // Every dictionary kanji that also fills the hole counts as right.
      const answers = [...this.kanji.keys()].filter((c) =>
        this.words.has(clues[0] + c) && this.words.has(clues[1] + c) && this.words.has(c + clues[2]) && this.words.has(c + clues[3]));
      const decoys = pick([...pool, ...this.lookAlikes(answer, 4)].map((k) => k.char)
        .filter((c, i, all) => !answers.includes(c) && !clues.includes(c) && all.indexOf(c) === i), 5, random);
      return { answer, clues, words, choices: pick([answer, ...decoys], 6, random) };
    }
    return undefined;
  }
}

export interface Cross {
  answer: string;
  clues: [string, string, string, string];
  words: [Word, Word, Word, Word];
  choices: string[];
}

export function pick<T>(items: readonly T[], count: number, random: () => number = Math.random): T[] {
  const copy = [...items];
  const n = Math.min(count, copy.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, n);
}
