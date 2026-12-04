import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { loadStrokes } from '../data.ts';
import type { Point } from '../lib/geometry.ts';
import { load, queue, record } from '../lib/progress.ts';
import { BOX, judge, prepare, type Mistake } from '../lib/stroke-match.ts';
import { go } from '../router.ts';
import { useKeys, type ViewProps } from './shared.tsx';

type Guide = 'trace' | 'memory';

const MESSAGE: Record<Mistake, string> = {
  backward: 'Right line, wrong direction. Start from the dot.',
  order: 'That stroke comes later.',
  short: 'Too short. Carry the stroke further.',
  long: 'Too long. Stop sooner.',
  place: 'Right shape, wrong place.',
  shape: 'Not that stroke. Look at its path.',
};

export function Write({ lex, level, char }: ViewProps) {
  const [order] = useState(() => queue(lex.levels.get(level)!.map((k) => k.char), 'write', load(), Date.now()));
  const current = char ?? order[0]!;
  const k = lex.kanji.get(current)!;
  const [strokes, setStrokes] = useState<Record<string, string[]>>();
  const [failed, setFailed] = useState(false);
  const [guide, setGuide] = useState<Guide>('trace');
  useEffect(() => { loadStrokes(level).then(setStrokes, () => setFailed(true)); }, [level]);
  const step = (by: number) => {
    const i = order.indexOf(current);
    go(`/write/${level}/${order[(i + by + order.length) % order.length]}`, true);
  };
  useKeys({ ArrowRight: () => step(1), ArrowLeft: () => step(-1) });

  if (failed) return <main class="center"><p>The strokes could not be loaded.</p></main>;
  return <main>
    <div class="status">
      <span>{k.meanings.slice(0, 2).join(', ')}</span>
      <span>
        <button aria-pressed={guide === 'trace'} onClick={() => setGuide('trace')}>Trace</button>
        <button aria-pressed={guide === 'memory'} onClick={() => setGuide('memory')}>Memory</button>
      </span>
    </div>
    {strokes && <Pad key={`${current}/${guide}`} char={current} paths={strokes[current]!} guide={guide}
      readings={[...k.on.slice(0, 2), ...k.kun.slice(0, 2).map((r) => r.replace('.', ''))].join('、')}
      onNext={() => step(1)} onMemory={() => setGuide('memory')} />}
  </main>;
}

interface PadProps {
  char: string;
  paths: string[];
  guide: Guide;
  readings: string;
  onNext: () => void;
  onMemory: () => void;
}

function Pad({ char, paths, guide, readings, onNext, onMemory }: PadProps) {
  const refs = useMemo(() => prepare(paths), [paths]);
  const [done, setDone] = useState(0);
  const [misses, setMisses] = useState(0);
  const [total, setTotal] = useState(0);
  const [peeked, setPeeked] = useState(false);
  const [note, setNote] = useState('');
  const [bad, setBad] = useState<readonly Point[]>();
  const [drawing, setDrawing] = useState<readonly Point[]>([]);
  // Which animation is showing: one stroke, the whole character, or nothing.
  const [demo, setDemo] = useState<{ kind: 'stroke' | 'all'; run: number }>();
  const live = useRef<{ id: number; points: Point[] } | undefined>(undefined);
  const svg = useRef<SVGSVGElement>(null);
  const complete = done >= paths.length;

  const at = (e: PointerEvent): Point => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * BOX, ((e.clientY - r.top) / r.height) * BOX];
  };
  const down = (e: PointerEvent) => {
    if (live.current || complete || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    svg.current!.setPointerCapture(e.pointerId);
    live.current = { id: e.pointerId, points: [at(e)] };
    setBad(undefined);
    if (demo?.kind === 'all') setDemo(undefined);
    setDrawing([...live.current.points]);
  };
  const move = (e: PointerEvent) => {
    if (live.current?.id !== e.pointerId) return;
    const events = e.getCoalescedEvents?.() ?? [];
    for (const p of events.length ? events : [e]) live.current.points.push(at(p));
    setDrawing([...live.current.points]);
  };
  const cancel = (e: PointerEvent) => {
    if (live.current?.id !== e.pointerId) return;
    live.current = undefined;
    setDrawing([]);
  };
  const up = (e: PointerEvent) => {
    if (live.current?.id !== e.pointerId) return;
    const points = live.current.points;
    live.current = undefined;
    setDrawing([]);
    const verdict = judge(points, refs, done);
    if (verdict.ok) {
      setDone(done + 1);
      setMisses(0);
      setNote('');
      setDemo(undefined);
      // Tracing is practice; only writing from memory counts as a review.
      if (done + 1 === paths.length && guide === 'memory') record('write', char, total === 0 && !peeked);
      return;
    }
    setTotal(total + 1);
    setMisses(misses + 1);
    setBad(points);
    setNote(verdict.mistake === 'order' && verdict.strokeIndex !== undefined
      ? `That is stroke ${verdict.strokeIndex + 1}. Stroke ${done + 1} comes first.` : MESSAGE[verdict.mistake]);
    // From memory, the first miss gets words and a starting dot; the second shows the stroke.
    if (misses >= 1 || guide === 'trace') setDemo({ kind: 'stroke', run: (demo?.run ?? 0) + 1 });
  };
  const restart = () => {
    setDone(0);
    setMisses(0);
    setTotal(0);
    setPeeked(false);
    setNote('');
    setBad(undefined);
    setDemo(undefined);
  };
  const showAll = () => {
    if (!complete) setPeeked(true);
    setDemo({ kind: 'all', run: (demo?.run ?? 0) + 1 });
  };
  const line = (p: readonly Point[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
  const start = !complete && (guide === 'trace' || misses > 0) ? refs[done]!.points[0]! : undefined;

  return <>
    <svg ref={svg} class="pad" viewBox={`0 0 ${BOX} ${BOX}`} role="img" aria-label={`Write ${char}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <path class="rule" d={`M${BOX / 2} 0V${BOX}M0 ${BOX / 2}H${BOX}`} />
      {guide === 'trace' && paths.slice(done).map((d) => <path key={`g${d}`} class="ghost" d={d} />)}
      {paths.slice(0, done).map((d) => <path key={`d${d}`} class={complete ? 'ink finished' : 'ink'} d={d} />)}
      {demo?.kind === 'stroke' && !complete && <path key={`s${demo.run}`} class="demo" pathLength={1} d={paths[done]} />}
      {demo?.kind === 'all' && paths.map((d, i) =>
        <path key={`a${demo.run}-${i}`} class="demo" pathLength={1} d={d} style={{ animationDelay: `${i * 0.6}s` }} />)}
      {start && <circle class="start" cx={start[0]} cy={start[1]} r={3} />}
      {bad && <polyline key={`m${total}`} class="miss" points={line(bad)} />}
      {drawing.length > 0 && <polyline class="ink" points={line(drawing)} />}
    </svg>
    <p class="note" role="status">
      {complete ? (total ? `${total} ${total === 1 ? 'miss' : 'misses'}` : 'Clean') : note || `${done}/${paths.length}`}
    </p>
    <p class="hint" lang="ja">{readings}</p>
    <div class="row">
      <button class="pill" onClick={showAll}>Show</button>
      <button class="pill" onClick={restart}>Again</button>
      {complete && guide === 'trace' && <button class="pill" onClick={onMemory}>From memory</button>}
      <button class={complete ? 'pill strong' : 'pill'} onClick={onNext}>Next</button>
    </div>
  </>;
}
