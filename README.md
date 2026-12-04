# Kanjimasu

Learn to read, connect and write the JLPT kanji. A static web app (TypeScript, Preact, Vite) that works offline.

- **Learn**: tap the character for the next one; swipe or use the arrow keys to go back.
- **Test**: type a reading (romaji or kana) or tap to reveal.
- **Write**: trace or write from memory; each stroke is checked for order, direction, length and place.
- **Words**: hop from a kanji to its words to their other kanji.
- **Puzzle**: find the kanji that makes a word with all four around it.

Progress is kept in the browser. The original Rails app (2013–2014) is at the tag `rails-2014`.

## Develop

    npm ci
    npm run dev
    npm test
    npm run build

## Rebuild the data

`public/data` is generated and committed. Extract these into one folder and run `node scripts/build-data.ts <folder>`:

- `jmdict-eng`, `kanjidic2-en` and `kradfile` JSON from [jmdict-simplified](https://github.com/scriptin/jmdict-simplified/releases) (last built from 3.6.2+20261201004531)
- `kanjivg-*.xml` from [KanjiVG](https://github.com/KanjiVG/kanjivg/releases) (last built from r20260714)

`data/legacy` holds the original app's kanji and word lists, which set the levels.

## Deploy

Cloudflare Workers static assets (`wrangler.jsonc`). GitHub Actions tests every push, and deploys `master` once the repository has the variable `DEPLOY=true` and the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Data licences

Dictionary files: © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html). Strokes: KanjiVG © Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The generated files in `public/data` carry the same licences.
