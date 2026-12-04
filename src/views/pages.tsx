import { link } from '../router.ts';
import { load, recordKey } from '../lib/progress.ts';
import type { ViewProps } from './shared.tsx';

export function All({ lex, level }: ViewProps) {
  const store = load();
  return <main>
    <div class="grid" lang="ja">{lex.levels.get(level)!.map((k) => {
      const box = Math.max(store[recordKey('read', k.char)]?.box ?? 0, store[recordKey('write', k.char)]?.box ?? 0);
      return <a key={k.char} href={`/learn/${level}/${k.char}`} onClick={link} class={box >= 4 ? 'known' : box ? 'started' : ''} title={k.meanings[0]}>{k.char}</a>;
    })}</div>
  </main>;
}

export function About() {
  const ext = { target: '_blank', rel: 'noreferrer' };
  return <main class="about">
    <h1><a href="/" onClick={link}>Kanjimasu</a></h1>
    <p>Learn to read, connect and write the kanji of the Japanese Language Proficiency Test.</p>
    <p>Your progress is stored on this device only.</p>
    <h2>Thanks to</h2>
    <ul>
      <li><a href="https://www.edrdg.org/" {...ext}>JMdict, KANJIDIC2 and KRADFILE</a>, property of the Electronic Dictionary Research and Development Group and used under its <a href="https://www.edrdg.org/edrdg/licence.html" {...ext}>licence</a> (CC BY-SA 4.0): readings, meanings, words and components.</li>
      <li><a href="https://github.com/scriptin/jmdict-simplified" {...ext}>jmdict-simplified</a>: those dictionaries as JSON (CC BY-SA 4.0).</li>
      <li><a href="https://kanjivg.tagaini.net/" {...ext}>KanjiVG</a>, © Ulrich Apel (<a href="https://creativecommons.org/licenses/by-sa/3.0/" {...ext}>CC BY-SA 3.0</a>): stroke order and shapes.</li>
      <li><a href="https://www.tanos.co.uk/jlpt/" {...ext}>Jonathan Waller</a>: the kanji at each JLPT level.</li>
    </ul>
    <p>The data files this site derives from those sources are shared under the same licences.</p>
  </main>;
}
