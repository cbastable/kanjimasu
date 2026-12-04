// Compile the open dictionaries into public/data. Usage: node scripts/build-data.ts <folder holding the extracted sources>
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { flattenPath } from '../src/lib/geometry.ts';
import { LEVELS, type KanjiRow, type WordRow } from '../src/lib/types.ts';

const src = process.argv[2];
if (!src) throw new Error('Give the folder that holds the extracted sources (see README).');
const root = join(import.meta.dirname, '..');
const find = (prefix: string) => {
  const f = readdirSync(src).find((n) => n.startsWith(prefix));
  if (!f) throw new Error(`No ${prefix}* in ${src}`);
  return readFileSync(join(src, f), 'utf8');
};
const list = (name: string) => readFileSync(join(root, 'data/legacy', name), 'utf8').split(/\s+/).filter(Boolean).map((s) => s.normalize('NFC'));

const kanjidic = new Map<string, any>(JSON.parse(find('kanjidic2')).characters.map((c: any) => [c.literal, c]));
const krad: Record<string, string[]> = JSON.parse(find('kradfile')).kanji;
const jmdict = JSON.parse(find('jmdict')).words as any[];
const xml = find('kanjivg');

const strokesOf = new Map<string, string[]>();
for (const m of xml.matchAll(/<kanji id="kvg:kanji_([0-9a-f]+)">([\s\S]*?)<\/kanji>/g)) {
  strokesOf.set(String.fromCodePoint(parseInt(m[1]!, 16)), [...m[2]!.matchAll(/ d="([^"]+)"/g)].map((p) => p[1]!));
}

const out = join(root, 'public/data');
mkdirSync(out, { recursive: true });
const write = (name: string, value: unknown) => writeFileSync(join(out, name), JSON.stringify(value));

const levelOf = new Map<string, number>();
const kanji: Record<string, KanjiRow[]> = {};
for (const [li, level] of LEVELS.entries()) {
  const strokes: Record<string, string[]> = {};
  const rows: { row: KanjiRow; grade: number; freq: number }[] = [];
  for (const ch of list(`${level}-kanji.txt`)) {
    if (levelOf.has(ch)) continue;
    const info = kanjidic.get(ch), paths = strokesOf.get(ch);
    if (!info || !paths?.length) { console.warn(`${level}: no ${info ? 'strokes' : 'entry'} for ${ch}, left out`); continue; }
    paths.forEach((d) => flattenPath(d));
    const group = info.readingMeaning?.groups ?? [];
    const readings = (t: string) => group.flatMap((g: any) => g.readings.filter((r: any) => r.type === t).map((r: any) => r.value)) as string[];
    const meanings = group.flatMap((g: any) => g.meanings.filter((x: any) => x.lang === 'en').map((x: any) => x.value)).filter((m: string) => !/radical [(]no/.test(m)) as string[];
    levelOf.set(ch, li);
    strokes[ch] = paths;
    rows.push({
      row: [ch, readings('ja_on'), [...new Set(readings('ja_kun'))], meanings.slice(0, 5), (krad[ch] ?? []).join('')],
      grade: info.misc.grade ?? 99, freq: info.misc.frequency ?? 9999,
    });
  }
  // School grade, then newspaper frequency: simple everyday characters first.
  rows.sort((a, b) => a.grade - b.grade || a.freq - b.freq);
  kanji[level] = rows.map((r) => r.row);
  write(`strokes-${level}.json`, strokes);
  console.log(level, rows.length, 'kanji');
}
write('kanji.json', kanji);

const legacy = new Set(LEVELS.flatMap((l) => list(`${l}-words.txt`)));
const words = new Map<string, { row: WordRow; score: number }>();
for (const entry of jmdict) {
  for (const form of entry.kanji) {
    const text: string = form.text.normalize('NFC');
    const chars = [...text];
    if (chars.length < 2 || chars.length > 4 || !chars.every((c) => levelOf.has(c))) continue;
    if (!form.common && !legacy.has(text)) continue;
    if (form.tags.some((t: string) => t === 'iK' || t === 'sK')) continue;
    const kana = entry.kana.find((k: any) => k.appliesToKanji.some((a: string) => a === '*' || a === form.text) && !k.tags.includes('sk'));
    const sense = entry.sense.find((s: any) => s.appliesToKanji.some((a: string) => a === '*' || a === form.text));
    const gloss = sense?.gloss.filter((g: any) => g.lang === 'eng').slice(0, 3).map((g: any) => g.text).join(', ');
    if (!kana || !gloss) continue;
    // Several entries can share a spelling (一時: いちじ, ひととき). Prefer a common reading.
    const score = (form.common ? 4 : 0) + (kana.common ? 2 : 0);
    const seen = words.get(text);
    if (seen && seen.score > score) continue;
    if (seen && seen.score === score) {
      // Equally good entries with different readings are both shown, two at most.
      if (seen.row[1] !== kana.text && !seen.row[1].includes(' / ')) {
        seen.row[1] += ' / ' + kana.text;
        seen.row[2] += ' / ' + gloss;
      }
      continue;
    }
    const level = Math.max(...chars.map((c) => levelOf.get(c)!));
    words.set(text, { score, row: [text, kana.text, gloss, level, form.common ? 1 : 0] });
  }
}
const rows = [...words.values()].map((w) => w.row).sort((a, b) => b[4] - a[4] || a[3] - b[3] || a[0].length - b[0].length);
write('words.json', rows);
console.log(rows.length, 'words,', rows.filter((r) => r[4]).length, 'common;', [...legacy].filter((w) => !words.has(w)).length, 'of', legacy.size, 'original words not in JMdict under that spelling');
