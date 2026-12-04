import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { loadLexicon } from './data.ts';
import { link, useRoute } from './router.ts';
import type { Lexicon } from './lib/lexicon.ts';
import { LEVELS, type Level } from './lib/types.ts';
import { Learn } from './views/learn.tsx';
import { Test } from './views/test.tsx';
import { Write } from './views/write.tsx';
import { Walk } from './views/walk.tsx';
import { Puzzle } from './views/puzzle.tsx';
import { About, All } from './views/pages.tsx';
import './style.css';

const MODES = [['learn', 'Learn'], ['test', 'Test'], ['write', 'Write'], ['walk', 'Words'], ['puzzle', 'Puzzle']] as const;
const LEVEL_KEY = 'kanjimasu.level';

function savedLevel(): Level | undefined {
  try { return LEVELS.find((l) => l === localStorage.getItem(LEVEL_KEY)); } catch { return undefined; }
}

function App() {
  const [lex, setLex] = useState<Lexicon>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const route = useRoute();
  useEffect(() => {
    setFailed(false);
    loadLexicon().then(setLex, () => setFailed(true));
  }, [attempt]);

  // /mode/level/character
  const mode = route[0] === 'all' || MODES.some((m) => m[0] === route[0]) ? route[0]! : 'learn';
  const named = LEVELS.find((l) => route.includes(l));
  const given = lex && route.slice(1).find((r) => lex.kanji.has(r));
  const home = given ? lex!.kanji.get(given)!.level : undefined;
  const level = named ?? home ?? savedLevel() ?? 'n5';
  useEffect(() => {
    try { localStorage.setItem(LEVEL_KEY, level); } catch { /* storage blocked */ }
  }, [level]);

  if (route[0] === 'about') return <About />;
  if (failed) {
    return <main class="center">
      <p>The dictionary could not be loaded.</p>
      <button class="pill" onClick={() => setAttempt(attempt + 1)}>Try again</button>
    </main>;
  }
  if (!lex) return <main class="center" aria-busy="true" />;

  // Words wanders across levels; the other modes stay inside one.
  const char = given && (mode === 'walk' || home === level) ? given : undefined;
  const props = { lex, level, char };
  const key = `${mode}/${level}`;

  return <>
    <header>
      <nav aria-label="Level">
        {LEVELS.map((l) => <a key={l} href={`/${mode}/${l}`} onClick={link} aria-current={l === level ? 'true' : undefined}>{l.toUpperCase()}</a>)}
      </nav>
      <nav aria-label="More">
        <a href={`/all/${level}`} onClick={link} aria-current={mode === 'all' ? 'page' : undefined}>All</a>
        <a href="/about" onClick={link}>About</a>
      </nav>
    </header>
    {mode === 'learn' && <Learn key={key} {...props} />}
    {mode === 'test' && <Test key={key} {...props} />}
    {mode === 'write' && <Write key={key} {...props} />}
    {mode === 'walk' && <Walk key={key} {...props} />}
    {mode === 'puzzle' && <Puzzle key={key} {...props} />}
    {mode === 'all' && <All key={key} {...props} />}
    <nav class="modes" aria-label="Mode">
      {MODES.map(([id, label]) => {
        const to = id === 'puzzle' || !char ? `/${id}/${level}` : `/${id}/${id === 'walk' ? level : home}/${char}`;
        return <a key={id} href={to} onClick={link} aria-current={id === mode ? 'page' : undefined}>{label}</a>;
      })}
    </nav>
  </>;
}

render(<App />, document.getElementById('app')!);
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js');
