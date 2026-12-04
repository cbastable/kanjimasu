import { useState } from 'preact/hooks';
import { pick } from '../lib/lexicon.ts';
import type { Kanji } from '../lib/types.ts';
import { go } from '../router.ts';
import { Readings, useKeys, useSwipe, type ViewProps } from './shared.tsx';

export function Learn({ lex, level, char }: ViewProps) {
  const ordered = lex.levels.get(level)!;
  const [shuffled, setShuffled] = useState<Kanji[]>();
  const list = shuffled ?? ordered;
  const index = Math.max(0, list.findIndex((k) => k.char === char));
  const k = list[index]!;
  const step = (by: number) => go(`/learn/${level}/${list[(index + by + list.length) % list.length]!.char}`, true);
  const { swiped, handlers } = useSwipe(() => step(1), () => step(-1));
  useKeys({ ArrowRight: () => step(1), ' ': () => step(1), ArrowLeft: () => step(-1) });

  return <main {...handlers}>
    <div class="status">
      <span>{index + 1}/{list.length}</span>
      <button onClick={() => setShuffled(shuffled ? undefined : pick(ordered, ordered.length))} aria-pressed={!!shuffled}>Shuffle</button>
    </div>
    <button class="glyph" lang="ja" aria-label={`${k.char}. Next kanji`} onClick={() => { if (!swiped.current) step(1); }}>{k.char}</button>
    <Readings k={k} />
    <p class="meaning">{k.meanings.join(', ')}</p>
  </main>;
}
