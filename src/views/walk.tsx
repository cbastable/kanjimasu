import { useEffect, useState } from 'preact/hooks';
import { link } from '../router.ts';
import { LEVELS } from '../lib/types.ts';
import { Readings, type ViewProps } from './shared.tsx';

/** Hop from a kanji to its words, and from a word to its other kanji. */
export function Walk({ lex, level, char }: ViewProps) {
  const k = lex.kanji.get(char ?? '') ?? lex.levels.get(level)![0]!;
  const [trail, setTrail] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  useEffect(() => {
    setMore(false);
    setTrail((t) => {
      const at = t.indexOf(k.char);
      return at >= 0 ? t.slice(0, at + 1) : [...t, k.char];
    });
  }, [k.char]);

  const at = LEVELS.indexOf(level);
  const all = lex.wordsWith(k.char);
  const known = all.filter((w) => w.common && LEVELS.indexOf(w.level) <= at);
  const words = more ? all : (known.length >= 4 ? known : all).slice(0, 12);
  const alike = lex.lookAlikes(k.char);
  const to = (c: string) => `/walk/${level}/${c}`;

  return <main>
    <div class="trail" lang="ja">{trail.filter((c) => c !== k.char).map((c) => <a key={c} href={to(c)} onClick={link}>{c}</a>)}</div>
    <div class="glyph small" lang="ja">{k.char}</div>
    <Readings k={k} />
    <p class="meaning">{k.meanings.slice(0, 3).join(', ')}</p>
    <ul class="words">
      {words.map((w) => <li key={w.text}>
        <span class="word" lang="ja">{[...w.text].map((c) => c === k.char ? <b>{c}</b> : <a href={to(c)} onClick={link}>{c}</a>)}</span>
        <span class="reading" lang="ja">{w.reading}</span>
        <span class="gloss">{w.meaning}</span>
      </li>)}
    </ul>
    {!words.length && <p class="note">No compound words for this one.</p>}
    {all.length > words.length && <button class="pill" onClick={() => setMore(true)}>All {all.length} words</button>}
    {alike.length > 0 && <p class="alike">Looks like <span lang="ja">{alike.map((o) => <a key={o.char} href={to(o.char)} onClick={link}>{o.char}</a>)}</span></p>}
  </main>;
}
