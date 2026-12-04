import { useMemo, useState } from 'preact/hooks';
import { normalizeReading } from '../lib/kana.ts';
import { load, queue, record } from '../lib/progress.ts';
import { Readings, useKeys, type ViewProps } from './shared.tsx';

export function Test({ lex, level, char }: ViewProps) {
  const [todo, setTodo] = useState(() => {
    const q = queue(lex.levels.get(level)!.map((k) => k.char), 'read', load(), Date.now());
    return char ? [char, ...q.filter((c) => c !== char)] : q;
  });
  const [shown, setShown] = useState(false);
  const [right, setRight] = useState(false);
  const [text, setText] = useState('');
  const k = lex.kanji.get(todo[0]!)!;

  const readings = useMemo(() => new Set([...k.on, ...k.kun].flatMap((r) => {
    const plain = r.replaceAll('-', '');
    return [normalizeReading(plain), normalizeReading(plain.split('.')[0]!)];
  })), [k]);

  const next = (ok: boolean) => {
    record('read', k.char, ok);
    const rest = todo.slice(1);
    // A miss comes back soon; a hit goes to the end.
    rest.splice(ok ? rest.length : Math.min(5, rest.length), 0, k.char);
    setTodo(rest);
    setShown(false);
    setRight(false);
    setText('');
  };
  const check = (e: Event) => {
    e.preventDefault();
    setRight(readings.has(normalizeReading(text)));
    setShown(true);
  };
  useKeys({
    ' ': () => setShown(true),
    Enter: () => { if (!shown) setShown(true); else next(!text || right); },
    ArrowRight: () => { if (shown) next(true); },
    ArrowLeft: () => { if (shown) next(false); },
  });

  return <main>
    <button class="glyph" lang="ja" aria-label={shown ? k.char : `${k.char}. Show the answer`} onClick={() => setShown(true)}>{k.char}</button>
    {!shown
      ? <form class="answer" onSubmit={check}>
          <input value={text} onInput={(e) => setText(e.currentTarget.value)} placeholder="Type a reading, or tap the kanji" aria-label="Reading"
            autocomplete="off" autocapitalize="off" spellcheck={false} />
        </form>
      : <>
          {text && <p class={right ? 'note good' : 'note bad'}>{right ? 'Right' : `Not a reading: ${normalizeReading(text)}`}</p>}
          <Readings k={k} />
          <p class="meaning">{k.meanings.join(', ')}</p>
          <div class="row">
            <button class="pill" onClick={() => next(false)}>Again</button>
            <button class="pill strong" onClick={() => next(true)}>Got it</button>
          </div>
        </>}
  </main>;
}
