import { Lexicon } from './lib/lexicon.ts';
import type { KanjiRow, Level, WordRow } from './lib/types.ts';

async function json<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

export async function loadLexicon(): Promise<Lexicon> {
  const [kanji, words] = await Promise.all([
    json<Record<Level, KanjiRow[]>>('/data/kanji.json'),
    json<WordRow[]>('/data/words.json'),
  ]);
  return new Lexicon(kanji, words);
}

const strokes = new Map<Level, Promise<Record<string, string[]>>>();

export function loadStrokes(level: Level): Promise<Record<string, string[]>> {
  let p = strokes.get(level);
  if (!p) {
    p = json<Record<string, string[]>>(`/data/strokes-${level}.json`);
    p.catch(() => strokes.delete(level));
    strokes.set(level, p);
  }
  return p;
}
