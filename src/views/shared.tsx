import { useEffect, useRef } from 'preact/hooks';
import type { Lexicon } from '../lib/lexicon.ts';
import type { Kanji, Level } from '../lib/types.ts';

export interface ViewProps { lex: Lexicon; level: Level; char: string | undefined }

export function Readings({ k }: { k: Kanji }) {
  return <div class="readings" lang="ja">
    <div class="on">{k.on.slice(0, 4).join('、')}</div>
    <div class="kun">{k.kun.slice(0, 5).map((r) => {
      const [stem, okurigana] = r.split('.');
      return <span key={r}>{stem}{okurigana && <i>{okurigana}</i>}</span>;
    })}</div>
  </div>;
}

export function useKeys(keys: Record<string, () => void>): void {
  const ref = useRef(keys);
  ref.current = keys;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      // Space and Enter already activate whichever control has the focus.
      if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof Element && e.target.closest('a,button')) return;
      const run = ref.current[e.key];
      if (run) { e.preventDefault(); run(); }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
}

/** Horizontal swipes, leaving taps and vertical scrolling alone. */
export function useSwipe(left: () => void, right: () => void) {
  const start = useRef<readonly [number, number] | undefined>(undefined);
  const swiped = useRef(false);
  return {
    swiped,
    handlers: {
      onTouchStart: (e: TouchEvent) => {
        const t = e.touches[0]!;
        swiped.current = false;
        start.current = [t.clientX, t.clientY];
      },
      onTouchEnd: (e: TouchEvent) => {
        const from = start.current, t = e.changedTouches[0]!;
        if (!from) return;
        const dx = t.clientX - from[0], dy = t.clientY - from[1];
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped.current = true;
          (dx < 0 ? left : right)();
        }
      },
    },
  };
}
