import { useEffect, useState } from 'preact/hooks';

export function go(path: string, replace = false): void {
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  dispatchEvent(new Event('route'));
}

function read(): string[] {
  try { return location.pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch { return []; }
}

export function useRoute(): string[] {
  const [route, set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    addEventListener('popstate', on);
    addEventListener('route', on);
    return () => { removeEventListener('popstate', on); removeEventListener('route', on); };
  }, []);
  return route;
}

/** Click handler for in-app links; modified clicks keep their browser meaning. */
export function link(e: MouseEvent): void {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  go((e.currentTarget as HTMLAnchorElement).getAttribute('href')!);
  scrollTo(0, 0);
}
