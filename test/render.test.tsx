// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';

vi.stubGlobal('fetch', async (path: string) =>
  new Response(readFileSync(join(import.meta.dirname, '../public', path), 'utf8')));

test('every mode renders', async () => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState(null, '', '/');
  await import('../src/main.tsx');
  const { go } = await import('../src/router.ts');
  const app = document.getElementById('app')!;
  await vi.waitFor(() => expect(app.querySelector('.glyph')?.textContent).toBe('日'));

  (app.querySelector('.glyph') as HTMLElement).click();
  await vi.waitFor(() => expect(app.querySelector('.glyph')?.textContent).toBe('一'));

  for (const [path, selector] of [['/test/n5', 'input'], ['/write/n5/%E6%9C%AC', 'svg.pad'], ['/walk/n5/%E6%9C%AC', '.words li'],
    ['/puzzle/n4', '.choices button'], ['/all/n1', '.grid a'], ['/about', '.about'], ['/learn/n2', '.glyph']] as const) {
    go(path);
    await vi.waitFor(() => expect(app.querySelector(selector), path).not.toBeNull());
  }
});
