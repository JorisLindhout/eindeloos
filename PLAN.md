# eindeloos — Product Plan

**eindeloos** (Dutch: *endless*) is an **infinite puzzle hell** dressed as heaven: a Vectorpark-soft place you enter willingly — and only over time notice you cannot leave.

Visual north star: **Metamorphabet / Vectorpark** — soft toy objects, almost no chrome, tactile delight — with puzzle-game grammar (legal moves, clear goals).

Status: **v1 built** — coins, sticks and jump in the stream; packing and toggle are on the [v1.1 todo](#v11-todo). Deviations from this plan are listed under [As built (v1)](#as-built-v1).

---

## Thesis

eindeloos is a forward-only stream of short tactile puzzles inside one unbroken world.

- One shared shell. Engines swap; the place does not.
- **Solve → next deal.** That is the only progression.
- **No way back.** No previous board, no level list, no completion, no “you finished.”
- **Abandon stays:** leaving, failing, or resetting does **not** advance the stream. Reset replays the same deal. The only forward key is a real solve.
- **Resume:** `localStorage` restores the current deal and in-puzzle progress. Closing the tab is the only exit; return = same board.
- **Endless:** multiple engines generate instances from seeds. Curated *kinds* feed engines; they are not a finite campaign.
- **Games set deal rules; the world sets loop rules.** Each deal owns its goal + `rulesText` + mode; the shell only owns forward-only / abandon-stays / shared palette.
- Short sits (about 1–5 minutes per deal). Board is the hero; brand is a quiet mark in the world.

---

## World rules

This is a **place**, not a puzzle menu.

| Rule | Meaning |
|---|---|
| Stay in world | No home screen, no pack picker, no meta lobby. You are always at a board. |
| Forward only | Stream index increases only on solve. |
| Abandon = stay | Reset / refresh / quit mid-deal → same seed, same cell. |
| No stream number | Never show `#4817`, progress %, or “puzzle 12 of ∞.” The abyss is unmarked. |
| No completion | No collection checklist, no trophy ending, no credits that imply an end. |
| Win is release | Brief settle, then the next deal appears. No score fanfare. |

---

## Heaven look, hell structure

**First impression = heaven.** Soft light, toy weight, quiet stage, kind materials — Vectorpark land. Someone should want to stay.

**Long play = hell discovered, not announced.** No “welcome to hell,” no stream counter, no demon UI. The trap is structural and slowly legible:

| Surface (heaven) | Depth (hell) |
|---|---|
| Soft materials, calm stage | Never runs out |
| Clear short goals, pleasant snap | No shoreline, no “done” |
| One quiet control: Again | Again is not freedom — same cell |
| “Again” feels helpful | Again returns you to the same cell |
| Resume feels kind | The place was waiting |
| Win feels like release | Release is only the next board |

### Discovery over time (no visible index)

Use `streamIndex` only behind the curtain to ease atmosphere — never show the number.

- **Early:** each world at full value, fuller win settle, gentler difficulty breath.  
- **Later:** every world slowly sinks toward dusk (darker, greyer), shorter win beat, meaner deals more often — still beautiful, never ugly-on-purpose.  
- **Copy:** stays deadpan; may get *sparser*, not snarkier. Never gloat.  
- **Optional micro-tells** (sparse): table grain wear, softer ambient, rule lines that assume you already know the place — not jump-scares.

Hell is the realization “there isn’t an ending,” not a palette swap to red.

Avoid streak pressure, daily shame, and leaderboards. Do not *tell* them they’re in hell; let length of stay do it.

---

## Voice (deadpan Dutch, in English)

Copy should feel **calm, dry, slightly formal** — Dutch deadpan rendered in English. Not jokey, not cruel, not motivational.

- Prefer plain statements: “Make a line.” / “One left.” / “Again.”
- Brand mark: **eindeloos** — unexplained in-UI is fine; meaning is optional discovery.
- Win: little or no text; the next board is the sentence.
- Avoid: “Great job!”, “Keep your streak alive!”, “Puzzle 12 of 25”, meme snark.

Example register (illustrative, not final):

- Rule: “Move coins. Touch two others. Make a straight line.”
- Reset control: “Again”
- Empty chrome elsewhere.

---

## Stack

| Choice | Decision |
|---|---|
| App | **SvelteKit + TypeScript** |
| Render | **DOM + SVG**, faux-2D (volume via shadow/light, not WebGL) |
| Game engine | **None** — rule modules + pointer drag |
| Physics | **None** — discrete legal moves |
| Persistence | **`localStorage`** (stream position, seed, puzzle state) — never shown as UI |
| Styling | CSS variables, expressive fonts, atmospheric stage |

---

## Shell (Vectorpark-quiet chrome)

```text
        [ soft full-bleed stage — the world ]

           eindeloos          ← quiet mark in-world, not app nav

              [ board ]

         one-line rule

              Again           ← only shell control besides the board
```

- **One recovery control: Again** — replays the current deal (same `n` / seed). Always available.
- **No Undo.** Misdrop or dead end → Again. Keeps chrome minimal; mistakes cost the whole cell restart (soft hell).
- No back, no skip, no previous, no visible index.
- No settings dashboard or streak panels in v1.

### Dead ends (guaranteed loss)

Some engines can reach a state where the goal is impossible (e.g. peg board with no jumps left and >1 peg; stick budget spent and goal unmet).

| Behavior | Decision |
|---|---|
| Auto-reset after a fatal move | **No** — feels like a slap; steals agency; false positives hurt |
| Auto-advance stream on failure | **No** — only a solve advances |
| User can **Again** at any time | **Yes** — including when stuck or after a misdrop |
| Within-deal Undo | **No** — not in the product |
| Soft “stuck” tell | **Optional**, only when `isUnsolvable(state)` is reliable: quiet visual and the rule line becomes a plain fact about the board — “No jumps left.” / “No moves left.” / “Moves spent.” / “Not in two.” / “Not from here.” — with Again as the obvious answer. Never a modal, never a verdict (“You lose.”, “Fail.”). |

Heaven surface: hands stay on the toys; one calm word. Hell structure: Again returns you to the same cell — you were never released.

---

## Endless model

### Engines first (multi-engine from the start)

v1 ships a **multi-engine stream**, not a single-mechanic demo. Minimum engines at first build:

1. **Coin rearrange** (A01–A06, A12)  
2. **Matchstick graphs** (A07–A10; A11 deferred)  
3. **Jump / peg** (B01, B02, B05) + **line hoppers** (B03, B04)  

Add as soon as stable (still v1 if feasible):

4. **Packing** (C01–C04)  
5. **Toggle** (D01–D02)  

### No folk cameos in the stream

Famous one-shots (**D03** wolf/goat/cabbage, **D04** missionaries/cannibals, **B06** fox & geese, ferry MAYBEs) are **cut from eindeloos** — not rare spice.

They create landmarks, die after one solve, and need extra UI dialects. That fights unmarked infinite hell.

Park them outside the product unless a future **generative** ferry/hunt engine exists. Charm comes from materials + deadpan voice + engine variety, not celebrity puzzles.

| Type | Role | In stream? |
|---|---|---|
| **Engine** | Family with `deal(seed)` | Yes |
| **Folk one-off** | Famous fixed puzzle | **No** |

Architecture: **engines × seed stream** only. Kinds are configs/goals on those engines.

### Module contract

```text
id, title, pack, difficultyBand
primitives[]
deal(seed) -> { initialState, rulesText, meta }
legalMove(state, action) -> bool
apply(state, action) -> state
isSolved(state) -> bool
serialize(state) / deserialize(data)
```

### Stream (hidden)

- Internal monotonic index `n = 0, 1, 2, …` — **never displayed**.
- Increases **only** when `isSolved` fires and the next deal is dealt.
- Picker rotates engines with cooldown + difficulty breath (calm → spike → calm).
- No API for previous deal. No skip. Abandon/reset keeps `n` and the same deal.

### How seeds work

The stream index is the identity of “where you are in hell.” The seed is a **deterministic recipe** for the board at that index — not the full save game.

```text
n = streamIndex                    // 0, 1, 2, … only grows on solve
engineId = pickEngine(n)           // pure function of n (+ pacing tables)
seed = hash(n)                     // or hash(n, engineId); fixed algorithm + version
deal = engines[engineId].deal(seed)
```

Properties:

- Same `(engineId, seed)` always → same initial board + rulesText + goal.  
- `n` advances → new engine pick (maybe) + new seed → new deal.  
- **Reset / Again** = throw away in-progress state, re-run `deal(seed)` for the current `n`. Does not change `n` or seed.  
- **Solve** = `n += 1`, compute new engine/seed, fresh deal.  
- Seeds are not random at play time; “random” is only in how `hash(n)` feels. Optional: `hash(n, contentVersion)` so you can reshuffle the universe later without renaming the app.
- **No seed history.** Past and future seeds are not stored — only the current `n` (plus current deal pin + `state`). Any past seed is recomputable as `hash(n)` if needed, but the product never goes back.

Picker and hash must be **pure and versioned** (`eindeloos/v1`). If they change, either migrate saves or accept that old `n` maps to different boards (document as a content version bump).

### Persistence

**No — the seed is not the only thing in `localStorage`.**

Seed (or even just `n`) is enough to rebuild the *starting* deal. Resume-where-you-left-off also needs the **in-progress puzzle state** (coin positions, sticks left, moves used, etc.).

`localStorage` key e.g. `eindeloos/v1`:

```text
contentVersion: number       // bump when deal/hash/picker rules change
streamIndex: number          // hidden; source of truth for place in stream
engineId: string             // stored so a picker change doesn’t remount a different engine mid-deal
seed: string | number        // stored for the same reason; also inspectable in debug
state: serialized puzzle     // REQUIRED for mid-deal resume
updatedAt: number
```

Minimal theoretically: `{ streamIndex, state }` if `engineId` and `seed` are always recomputed as pure functions of `streamIndex` **and** you never change those functions. We still **store engineId + seed** so an in-flight deal doesn’t mutate under someone’s fingers after a content update.

On load: restore `state` onto that deal. If missing/corrupt: `streamIndex = 0`, deal fresh.  
**Again:** keep `streamIndex` / `engineId` / `seed`; replace `state` with `deal(seed)` initial.  
Persistence is kindness and trap — not a progress display.

---

## UI palette

| Primitive | Use |
|---|---|
| Draggable tokens | Coins, pegs, frogs |
| Snap anchors | Discrete boards |
| Tap-select + destination | Ambiguous moves / hoppers when drag is unclear |
| Rotate / flip | Sticks, polyominoes |
| Move / remove edges | Matchsticks |
| Jump-and-remove | Peg solitaire |
| Move budget | “Move two.” |
| Again · rule line · win settle | Shell — **Again only**; no undo, no back, no index |

---

## Collection (kinds)

See [`PUZZLE_COLLECTION.md`](./PUZZLE_COLLECTION.md).

Kinds feed engines. Endless comes from `deal(seed)`, not from exhausting the table.

---

## Design posture

- **Looks like Vector land / heaven** at first glance — soft, toy-like, inviting.
- Vectorpark grammar: each engine is its own near-monochrome, mostly dark world (one hue in 3–4 values) with a single pop of colour. Flat fills; gradients only to shade a side face; hard flat cast shadows; depth is a darker side band, never highlights or gloss. Worlds: coins = night tower (navy, orange pop), sticks = grove (thin green edges, tangerine joints), jump = sand (tan, sky-blue flock, yellow mark). Palettes live in `src/lib/ui/palette.ts`.
- Tokens: colour is a typed palette per world with meaning-based roles (`bg`, `ink`, `marker`, `piece`, `accent`…), emitted as CSS variables on the stage. Opacity steps, motion (durations, easings), type and space are CSS variables in `app.css` `:root`; Svelte fade timings are `FADE` in `src/lib/ui/motion.ts`. Board geometry (stick thickness, coin radius, snap reach) stays local to each board. The dev-only `/gallery` shows the token set live.
- Expressive typography (not Inter/Roboto/Arial/system default stacks).
- The stage takes the current engine's world and fades between worlds on each solve; atmosphere dims every world toward dusk as hidden `streamIndex` grows.
- Motion: lift, snap, illegal refuse, win settle (2–3 intentional motions); win beat may shorten later.
- Avoid purple-glow / cream-serif / broadsheet AI clichés.
- Never ugly-on-purpose; hell is not a horror skin.

---

## Locked decisions

| Topic | Decision |
|---|---|
| Name | **eindeloos** |
| Framing | **Infinite puzzle hell** under a **heaven surface** |
| Place | Stay in world — no meta lobby |
| Navigation | Forward only on **solve** |
| Abandon | **Stay** — same deal |
| Stream number | **Hidden** — never shown |
| Engines at start | **Multiple** (coins + sticks + jump/hoppers) |
| Folk cameos | **None in stream** (B06, D03, D04 parked) |
| Coin move law | **Triangular lattice; place touching ≥2** (`strip-slide` sub-mode for A04-like) |
| Stick move law | **Square-grid unit edges; relocate or remove; budget = max moves** |
| Jump move law | **`peg-remove` + `line-hop` modes** in one engine |
| A11 / diagonals | **v1.1** — ortho sticks in v1 |
| Recovery chrome | **Again only** — no Undo |
| Dead end | **No auto-reset**; Again anytime; optional soft stuck tell |
| Atmosphere | **Subtle asymptotic** cool-down via hidden `n` |
| Rules storage | **Laws in TS engines; deal/goal catalogs as TS consts (JSON optional later)** |
| Voice | **Deadpan Dutch register, English words** — sparser over time, never gloating |
| Look | **Vectorpark heaven**; hell discovered through duration + structure |
| Resume | `localStorage` |
| Stack | SvelteKit + TypeScript |

---

## Engine roster (stream)

| Engine | Kinds | Notes |
|---|---|---|
| **Coins** | A01–A05, A12 | Built (A06 deferred, see As built) |
| **Sticks** | A07–A10 | Built; A11 deferred |
| **Jump** | B01–B05 | Built: `peg-remove` + `line-hop` |
| **Packing** | C01–C04 | v1.1 todo |
| **Toggle** | D01–D02 | v1.1 todo |

**Parked (out of stream):** B06, D03, D04, ferry/hunt MAYBEs.

---

## Coin engine — locked rules

Applies to kinds **A01–A06, A12** (configs/goals on one engine). Each *deal* still states its own goal line; the **move law** is shared.

### Board

- Coin centers live on a **triangular lattice** (hex adjacency of cells).
- One coin per cell. Empty cells are legal landing candidates.
- Board radius / active window sized to the deal (small; stays in one viewport).

### Move

- Drag (or pick + place) **one** coin per move.
- A placement is legal iff the target cell is empty **and** adjacent to **at least two** currently occupied cells (the moved coin will **touch ≥2** others).
- No jumping, no stacking, no “hover in free space.”
- No within-deal undo; **Again** restores the dealt start.

### Goals (per deal — examples)

| Kind spirit | Goal predicate (boolean) |
|---|---|
| Diamond → line / line family | All coins colinear on a lattice line |
| Triangle / nest | Occupied set matches a target shape class (e.g. triangle hull + optional center) |
| Pyramid reverse | Occupied set equals the inverted triangle of the same size |
| Color swap | On a 1D lattice strip with one hole: colors swapped (may use a **strip sub-mode** — see below) |
| Touching all | Every coin has ≥2 neighbors |
| Break cluster | No two coins adjacent; optional move budget |
| Cross → square | Occupied set equals four corners of a lattice square (center empty) |

Deals are `{ occupied cells, goal predicate, rulesText, optional moveBudget, optional piece colors }`.

### Strip sub-mode (A04-style)

Some deals use a **line of slots + one hole**: slide into the adjacent empty slot only (no “touch two” test). Same engine shell; `deal` sets `mode: "lattice-touch2" | "strip-slide"`. Default / majority of stream: **`lattice-touch2`**.

### Generation duties

- `deal(seed)` must return a start that is **solvable** to the goal under the locked move law (search / known templates + mutation).
- Reject trivial deals (already solved, or one forced move with no thought) via simple filters.
- `rulesText` is deadpan and goal-specific, e.g. “Touch two. Make a line.”

### Why this lock

- Matches the folk coin-rearrange family (including diamond→line).
- Discrete, easy to validate, easy to generate on a lattice.
- One hand-feel across most coin deals; strip-slide is the only intentional variant.

---

## Stick engine — locked rules

Applies to kinds **A07–A10** in v1 (**A11** → v1.1 with diagonals). Goals vary per deal; **move law** is shared.

### Board

- Sticks lie on **unit edges** of a **square grid** (horizontal + vertical only in v1 — no diagonals until a deal family needs them).
- At most one stick per edge.
- Active grid sized to the deal; stays in one viewport.

### Modes

| Mode | Law | Used by |
|---|---|---|
| **`relocate`** | Take one stick from an occupied edge; place on an empty unit edge. Up to `budget` moves (usually 2 or 3). | A07, A08, A10 |
| **`remove`** | Delete one stick per move. Up to `budget` removals (usually 2 or 3). No placing. | A09 (A11 deferred) |

- No sliding along joints as a special case — relocate is pick up + place.
- No within-deal undo; **Again** restores the dealt start.
- Order of moves is free.
- **Budget lock:** player may make **up to** `budget` moves; `isSolved` when the goal predicate holds and `movesUsed ≤ budget`. Generator targets deals solvable within budget (and not already solved). Copy may still say “Move two.” in deadpan — meaning the allowance, not a ritual of wasting moves.

### Goals (per deal)

| Kind spirit | Goal predicate |
|---|---|
| Move N → M squares | Count of unit squares (4-cycles of sticks) equals M |
| Remove N → M squares | Same, after removals |
| Triangle trim | Count of unit triangles equals M *(requires diagonal edges — defer to v1.1 or encode triangles as half-diagonals later; **v1 stick goals stick to orthogonal unit squares + edge-set targets**)* |
| Fish / arrow flip | Occupied edge set matches a target figure (rotated/mirrored template) |

**v1 stick goals:** unit-square counts + exact edge-set templates (arrow/fish). Pure triangle-count deals (A11) wait until diagonal edges are enabled, or A11 is re-specified as square-count / template.

### Generation duties

- `deal(seed)` → `{ edges, mode, budget, goal, rulesText }` solvable under the law.
- Filter already-solved and no-thought deals.
- Deadpan `rulesText`, e.g. “Move two. Four squares.” / “Remove two. Two squares.”

---

## Where rules live (TS vs JSON)

Rules are **code**. Content is **data**.

| What | Format | Why |
|---|---|---|
| Move laws, `legalMove`, `apply`, `isSolved`, `deal(seed)`, solvability search | **TypeScript modules** (`src/lib/engines/*.ts`) | Logic, typed state, tests — not JSON |
| Goal kinds, budgets, lattice sizes, copy templates, authored start layouts | **Data** as `as const` in `.ts` **or** `.json` loaded by the engine | Easy to expand without rewriting laws |
| Stream pacing weights, engine idle cooldown | **Data** (TS const or JSON config) | Tune without touching rules |
| Player progress | **`localStorage`** (runtime) | Not source files |

**Recommendation for eindeloos:**

1. **One TS module per engine** — `coins.ts`, `sticks.ts`, `jump.ts` — owning the locked laws above.  
2. **Deal recipes / goal catalogs** as typed data next to the engine (`coins.goals.ts` or `coins.goals.json`). Prefer **`.ts` consts** while the schema is still moving (typecheck, imports, no fetch). Switch hot catalogs to JSON later if non-devs edit them.  
3. **Do not** put `legalMove` in JSON (no scripting-in-JSON).  
4. No folk-cameo data path in v1 — engines and generative catalogs only.

So: *“Touch two. Make a line.”* is data/copy; *whether that placement is legal* is TypeScript.

---

## Jump engine — locked rules

One module (`jump.ts`) with two modes. Shared shell: discrete holes, drag or tap-to-empty.

### Mode `peg-remove` (B01, B02, B05)

- Board: holes on a small graph (cross, trimmed English, triangle).
- Move: jump a peg over an **adjacent** peg into an empty hole along an allowed axis; remove the jumped peg.
- Triangle boards: jumps along triangle lattice axes (not arbitrary diagonals in screen space).
- Goal: typically one peg left (optional: must be a specific hole, e.g. center).
- Dead end: no legal jumps and not solved → unsolvable; soft tell optional; Again — no auto-reset.

### Mode `line-hop` (B03, B04)

- Board: 1D strip of slots, exactly one hole; pieces have a facing/side (two flocks).
- Move: slide into the adjacent hole, **or** jump a single opposing piece into the empty slot beyond. **No removing** pieces.
- Goal: flocks exchanged / sides swapped (deal specifies).
- Generative: strip length and flock counts from seed (keep short for viewport).

---

## Atmosphere shift — locked

Late-stream mood is **subtle and asymptotic**, not chaptered.

- Factor like `1 - exp(-n / τ)` with large τ (hundreds of solves).
- May ease: dimmer, greyer worlds, thinner win settle, slightly meaner deal mix, sparser copy.
- Never a hard “act 2” gate, never ugly-on-purpose, never announced.
- Structural hell (endless / no back / Again = same cell) does the heavy lifting; visuals only whisper.

---

## v1.1 todo

- **Diagonal sticks** (aesthetic yes): enable opt-in or full diagonal edges for triangle-count deals and richer arrow/fish figures; restore true **A11** triangle goals. Until then A11 stays deferred / rewritten to ortho goals only in v1.
- **Packing engine** (C01–C04): new `packing.ts` module + board renderer; add `'packing'` to `EngineId` and `ENGINE_ROTATION`, bump `CONTENT_VERSION`.
- **Toggle engine** (D01–D02): new `toggle.ts` module + board renderer; same registration steps as packing.
- **A06 break cluster**: needs a coin move law that can leave contact (see As built), or a strip/budget variant.

---

## Open locks (small)

- Exact τ / curves for atmosphere (tune in playtests) — v1 ships τ = 400, settle 1400 → 700 ms, terse copy up to 85%  
- ~~How aggressive `isUnsolvable` soft-tells are per engine~~ — v1: sticks budget spent, pegs no jumps, hop no moves, coins budget spent or no legal placement. The tell is the rule line stating the fact (`Engine.deadEndText`), e.g. “No jumps left.”  
- ~~Line-hop facing presentation~~ — two colours plus a subtle lean/notch toward the walking direction  
- ~~Whether Again is a text label…~~ — one quiet word under the board, always visible

---

## As built (v1)

Where the code knowingly departs from the locked rules above:

- **A04 strip:** a coin may slide into the hole **or hop over one coin** into it. Slide-only cannot swap colours on a one-hole strip, so the plan's A04 goal was unreachable.
- **A06 break cluster:** deferred. Under touch-two every placed coin touches two others, so “no two adjacent” can never be reached.
- **A12 cross → square:** a square of four is not a lattice shape on the hex grid; mapped to a **ring** goal instead.
- **A02 nest:** generalised to shape goals (diamond, triangle, ring, hexagon), matched up to rotation and translation.
- **Stick goals:** counts are of **small** (unit) squares, and every deal adds “No strays.” (every stick must be part of a square). This makes goals unambiguous and makes exact budget search tractable.
- **Line-hop goal:** flocks swapped; the hole may end anywhere (2+2 takes 7 moves, 3+3 takes 14).
- **Stream:** n = 0 is always coins; engines never repeat back to back. A solve writes n + 1 immediately, before the settle animation.
- **Debug overlay:** `?debug` in dev only (shows n, engine, kind, band, par, seed; `n` key skips). Compiled out of production.

---

## Non-goals (v1)

- Accounts, cloud sync, leaderboards  
- Visible counters, streaks, daily completion  
- Skip / previous / level select  
- Real 3D / WebGL  
- Hint systems, ads  
- Folk cameo scheduler / celebrity one-offs in the stream  
- Explicit hell branding in the UI  
- Building before you ask  

---

## Next (when you say build) — done in v1

1. Scaffold SvelteKit **eindeloos**  
2. In-world shell — Vectorpark heaven, no index, no back  
3. Multi-engine stream only: coins + sticks + jump (no cameos)  
4. Solve → next; reset stays; `localStorage` resume  
5. Deadpan English copy; subtle atmosphere tied to hidden `streamIndex`  
6. README + runnable dev server  
