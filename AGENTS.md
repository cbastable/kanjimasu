# Kanjimasu

See `README.md` for what it is and how to build it.

- Keep the UI extremely minimal: the character is the page, and tapping it moves on.
- Accounts and sync are deferred (Conrad, December 2026). Progress stays local; keep `src/lib/progress.ts` records mergeable (one timestamp per record).
- No Heroku. Hosting is Cloudflare static assets.
- Never edit `public/data` by hand; change `scripts/build-data.ts` and rebuild. Keep the attributions on the About page.
- `npm test` checks the stroke matcher against every stroke of every kanji. Run it after touching `src/lib/stroke-match.ts`.
- The repository is public.
