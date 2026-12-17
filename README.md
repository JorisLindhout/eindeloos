# eindeloos

An endless puzzle stream dressed as heaven. Solve a board and the next one arrives. There is no index, no back and no skip. **Again** restarts the same board. See [PLAN.md](PLAN.md) for the product plan and [PUZZLE_COLLECTION.md](PUZZLE_COLLECTION.md) for the puzzle kinds.

Built with SvelteKit (Svelte 5) and deployed as a Cloudflare Worker.

## Develop

```sh
npm install
npm run dev
```

Open `/?debug` in dev to see the hidden stream index, engine, kind, band, par and seed. Press `n` to skip a board. The overlay is compiled out of production builds.

## Test

```sh
npm run test:unit -- --run   # engines, stream, persistence, game controller (Vitest)
npm run test:e2e             # smoke tests against the Workers preview (Playwright)
npm run check                # svelte-check
npm run lint                 # prettier + eslint
```

The unit tests start Miniflare via the Cloudflare adapter, and the e2e tests build the app and serve it with `wrangler dev` on port 4173.

## Deploy

```sh
npm run build
npx wrangler deploy
```

`wrangler.jsonc` points the Worker at `.svelte-kit/cloudflare/_worker.js` and serves static assets through the `ASSETS` binding. The page is prerendered, and all game state lives in `localStorage`.

## How it fits together

```
src/lib/core      rng + hashing, engine contract, hidden stream (n -> engine, seed, band),
                  atmosphere curve, localStorage save (eindeloos/v1)
src/lib/engines   one module per engine with its move law, generator and solver:
                  coins (lattice touch-two, strip), sticks (relocate, remove), jump (pegs, line-hop)
src/lib/game      Game controller: deal, act, Again, solve -> settle -> next, resume
src/lib/ui        board renderers (drag or tap), pieces, palette, dev debug overlay
src/routes        the single in-world page
```

- **Determinism:** `pinFor(n)` maps the hidden stream index to `{ engineId, seed, band }`. A deal is a pure function of `(seed, band)`, so Again and resume always rebuild the same board.
- **Content versioning:** bump `CONTENT_VERSION` in `src/lib/core/version.ts` whenever hashing, picking or a generator changes. A save stores its own pin and board state, so a player mid-board keeps that board, and the new rules take over from their next solve.
- **Adding an engine:** implement `Engine<S, A>` from `src/lib/core/types.ts`, register it in `src/lib/engines/index.ts` and `ENGINE_ROTATION`, and add a board renderer to `src/lib/ui/Cell.svelte`.
