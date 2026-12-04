import { useState } from 'preact/hooks';
import { useKeys, type ViewProps } from './shared.tsx';

/** Find the kanji that makes a word with each of the four around it (和同開珎). */
export function Puzzle({ lex, level }: ViewProps) {
  const [cross, setCross] = useState(() => lex.cross(level));
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const next = () => { setCross(lex.cross(level)); setWrong([]); setSolved(false); };
  const choose = (c: string) => {
    if (c === cross!.answer) setSolved(true);
    else if (!wrong.includes(c)) setWrong([...wrong, c]);
  };
  useKeys({
    ' ': () => { if (solved) next(); },
    ArrowRight: next,
    ...Object.fromEntries((cross?.choices ?? []).map((c, i) => [String(i + 1), () => { if (!solved) choose(c); }])),
  });
  if (!cross) return <main class="center"><p>No puzzles at this level.</p></main>;
  const [top, left, right, bottom] = cross.clues;

  return <main>
    <div class="cross" lang="ja">
      <span class="t">{top}</span><span class="l">{left}</span>
      {solved
        ? <button class="m" onClick={next} aria-label={`${cross.answer}. Next puzzle`}>{cross.answer}</button>
        : <span class="m hole" aria-label="Missing kanji" />}
      <span class="r">{right}</span><span class="b">{bottom}</span>
      <span class="arrow at">↓</span><span class="arrow al">→</span><span class="arrow ar">→</span><span class="arrow ab">↓</span>
    </div>
    {solved
      ? <>
          <ul class="words">{cross.words.map((w) => <li key={w.text}>
            <span class="word" lang="ja">{w.text}</span><span class="reading" lang="ja">{w.reading}</span><span class="gloss">{w.meaning}</span>
          </li>)}</ul>
          <button class="pill strong" onClick={next}>Next</button>
        </>
      : <>
          <p class="note">Which kanji makes a word with all four?</p>
          <div class="choices" lang="ja">{cross.choices.map((c) => <button key={c} disabled={wrong.includes(c)} onClick={() => choose(c)}>{c}</button>)}</div>
        </>}
  </main>;
}
