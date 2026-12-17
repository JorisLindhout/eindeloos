# Puzzle Collection (Engine Candidates)

Curated **kinds** for **eindeloos**: one shell, limited UI primitives, forward-only endless stream.

Product plan (name, endless model, stack, persistence): [`PLAN.md`](./PLAN.md).

Focus reference: classic **4-coin diamond → line** (discrete tokens, constrained moves, geometric goal).

**Important:** This file lists puzzle *kinds*. Endless comes from `deal(seed)` per engine — not from having only 25 fixed boards. Folk one-offs (B06, D03, D04) are **parked / out of stream** — no cameo scheduler.

---

## Admission rules

A puzzle is **IN** only if all of these hold:

1. Finite pieces on a board or plane  
2. Moves are discrete and programmatically checkable  
3. Goal is a clear boolean predicate  
4. Playable with the palette below (no new chrome)  
5. Rules fit in ≤2 sentences + one diagram  
6. No outside knowledge, wordplay, or lateral “trick reading” required  
7. Typical solve feels short (about 1–5 minutes), same calm product feel as the coin puzzle  
8. Fits the eindeloos loop: solvable instance can be dealt, won, and left behind (no need to revisit)

**Verdict key:** `IN` = belongs in the long-term pool · `MAYBE` = needs a small rule/UI stretch · `OUT` = wrong product

---

## UI palette (allowed primitives)

| Primitive | Use |
|---|---|
| Draggable tokens (circles / squares / pegs) | Coin, chip, frog, peg puzzles |
| Snap anchors / slots | Discrete boards, legal landing points |
| Tap-select + tap-destination | When free-drag is ambiguous |
| Rotate / flip piece | Matchsticks, small polyominoes |
| Add / move / remove edge (stick) | Matchstick graphs |
| Jump-and-remove | Peg solitaire family |
| Move budget / counter | “In 3 moves”, “move only 2 sticks” |
| Reset · rule line · win settle | Shared shell chrome (**no back / no previous deal**) |

If a candidate needs handwriting, continuous physics, multi-screen narrative, or a new control type → reject or park under MAYBE/OUT.

---

## Packs → engines

| Pack | Interaction mode | Endless role |
|---|---|---|
| **A — Rearrange** | Drag tokens / sticks to new geometry | Primary engines (coins first, then sticks) |
| **B — Jump** | Jump over / leap to empty | Engine with many seeded boards |
| **C — Place & rotate** | Place / rotate shapes into silhouette | Engine with many silhouettes |
| **D — Toggle** | Tap toggles | Toggle = generative; ferry kinds parked out of stream |

Stream pacing (see `PLAN.md`): multi-engine from the start; pick by cooldown + difficulty breath, then `deal(seed)`. Forward only on solve. Abandon/reset stays on the same deal. No visible stream number.

---

## IN — v1 collection (25)

### Pack A — Rearrange

| ID | Title | Family | Pieces | Rule (1 sentence) | Goal | Primitives | Diff | Source |
|---|---|---|---|---|---|---|---|---|
| A01 | Diamond to Line | Coins | 4 | **Coin engine:** move to empty lattice cell touching ≥2 coins. | Four coins on one lattice line | drag, snap | 1 | Folk classic |
| A02 | Square to Triangle | Coins | 4 | Same move law as A01. | Compact triangle (3 corners + 1 center) | drag, snap | 2 | Folk classic |
| A03 | Coin Pyramid Reverse | Coins | 6–10 | Same move law as A01. | Inverted triangle of the same size | drag, snap | 2 | Classic coin pyramid |
| A04 | Two Colors Swap | Coins | 6 | **Strip sub-mode:** slide into adjacent hole only. | Swap the two color groups | drag, snap | 2 | Sliding chips |
| A05 | Touching All | Coins | 5 | Same move law as A01. | Every coin has ≥2 neighbors | drag, snap | 2 | Geometry packing |
| A06 | Break the Cluster | Coins | 5 | Same move law as A01; optional move budget. | No two coins adjacent | drag, snap, budget | 2 | Inverse of A05 |
| A07 | Move 2 → 4 Squares | Matchsticks | ~12 | **Stick engine `relocate`:** up to 2 moves. | Exactly 4 unit squares | move edge, budget | 2 | Classic matchstick |
| A08 | Move 3 → 3 Squares | Matchsticks | ~12 | **`relocate`:** up to 3 moves. | Exactly 3 unit squares | move edge, budget | 2 | Classic matchstick |
| A09 | Remove 2 → 2 Squares | Matchsticks | ~12 | **`remove`:** up to 2 deletions. | Exactly 2 unit squares | remove edge, budget | 1 | Classic matchstick |
| A10 | Fish / Arrow Flip | Matchsticks | ~8 | **`relocate`:** up to budget; goal = target edge-set. | Figure matches flipped template | move edge, budget | 3 | Classic matchstick figures |
| A11 | Triangle Count Trim | Matchsticks | ~9 | **v1.1** — needs diagonal sticks; not in v1 stream | Leave N triangles | remove edge, budget | 2 | Classic matchstick |
| A12 | Cross to Square | Tokens | 5 | Same move law as A01. | Four corners of a lattice square (center empty) | drag, snap | 1 | Warm-up geometry |

### Pack B — Jump

| ID | Title | Family | Pieces | Rule (1 sentence) | Goal | Primitives | Diff | Source |
|---|---|---|---|---|---|---|---|---|
| B01 | Mini Peg Cross | Pegs | 5 pegs / 5 holes | Jump orthogonally over an adjacent peg into an empty hole; remove the jumped peg. | One peg left | jump-remove | 1 | Peg solitaire (tiny) |
| B02 | English Center (reduced) | Pegs | ~10–16 on a plus/cross subset | Same jump-and-remove on a trimmed English board. | One peg in the center | jump-remove | 3 | English peg solitaire |
| B03 | Toads & Frogs (short) | Jumpers | 3+3 + 1 hole | Toads slide/jump one way, frogs the other (classic). | Sides swapped | tap/drag, jump | 2 | Toads and Frogs |
| B04 | Sheep Leap Line | Jumpers | 4+4 + 1 hole | Same-side pieces slide forward into hole or jump opposing piece. | Flocks exchanged | tap/drag, jump | 3 | Hoppers / sheep-goats |
| B05 | Triangle Peg (Cracker Barrel mini) | Pegs | 6–10 on triangle | Jump-and-remove on a small triangular board. | One peg left | jump-remove | 2 | Triangle peg solitaire |
| B06 | ~~Fox & Geese (micro)~~ | Hunt | — | **Parked — out of stream** (folk one-off; breaks unmarked hell) | — | — | — | Parked |

### Pack C — Place & rotate

| ID | Title | Family | Pieces | Rule (1 sentence) | Goal | Primitives | Diff | Source |
|---|---|---|---|---|---|---|---|---|
| C01 | Four Tetromino Silhouette | Polyomino | 4 pieces | Rotate and place without overlap. | Fill a small fixed silhouette | drag, rotate, snap | 2 | Tetris-piece packing |
| C02 | Five Pentomino Tray | Polyomino | 5 of 12 | Rotate/flip allowed; place in a rectangle or shaped tray. | Tray filled | drag, rotate, flip | 3 | Pentomino subset |
| C03 | Stair Pack | Polyomino | 3–4 | Place tromino/tetromino stairs into an L or stair board. | Board filled | drag, rotate | 2 | Common packing toy |
| C04 | Dual Color Block Fit | Squares | 6–8 | Place dual-color domino-like bars on a grid (no overlap, stay in bounds). | Cover the board exactly | drag, rotate | 2 | Domino / bars packing |

### Pack D — Toggle & ferry

| ID | Title | Family | Pieces | Rule (1 sentence) | Goal | Primitives | Diff | Source |
|---|---|---|---|---|---|---|---|---|
| D01 | Lights Out 3×3 | Toggle | 9 cells | Tap a cell to flip it and its neighbors. | All lights off | tap toggle | 2 | Lights Out |
| D02 | Flip to Match | Toggle | 4–6 tiles | Tap flips a tile (and maybe one neighbor—keep rule fixed). | Match a target pattern | tap toggle | 1 | Tile flip |
| D03 | ~~Wolf, Goat, Cabbage~~ | Ferry | — | **Parked — out of stream** (folk one-off) | — | — | — | Parked |
| D04 | ~~Missionaries / Cannibals~~ | Ferry | — | **Parked — out of stream** (folk one-off) | — | — | — | Parked |

---

## MAYBE — stretch list (10)

| ID | Title | Why maybe | What’s needed |
|---|---|---|---|
| M01 | Full English Peg Solitaire (33 holes) | Fits rules, but long and can feel like a different product | Shorter boards preferred; offer as “marathon” pack later |
| M02 | Klotski / Dad’s Puzzle | Sliding block is on-palette, but UI is rectangles not coins | Add rect-token primitive deliberately |
| M03 | Rush Hour (micro, 4 cars) | Great rules; needs oriented block slides + exit cell | Block-slide primitive + “exit” goal |
| M04 | Hashiwokakero (tiny) | Edge-drawing fits “connectors,” but numbers/labels add chrome | Number labels on islands |
| M05 | Tangram (full 7) | Continuous rotation / aesthetic judging is messier than grid snap | Strict snap angles + silhouette mask |
| M06 | Instant Insanity (4 cubes) | Color faces; 3D stacking mental model | Cube face UI or unrolled net |
| M07 | Tower of Hanoi (4 disks) | Perfect rules fit; visually a different toy | Peg-stack primitive |
| M08 | River crossing with island | Same as D03/D04 but more states | Extra shore node in ferry graph |
| M09 | Matchstick “fix the equation” | Often slides into symbol/wordplay territory | Only keep pure geometry versions |
| M10 | Sodoku-like region fill (mini) | Logic pencil marks explode the UI | Reject unless single-tap digit + no notes |

---

## OUT — wrong fit (examples)

| Title | Why out |
|---|---|
| Lateral coin riddles (“how can 2 coins make 30¢”) | Wordplay / trick, not state+move |
| Nonograms / picross | Large grid + chrome-heavy |
| Rubik’s Cube | 3D continuous product, not this shell |
| Escape-room cipher / riddle pages | Narrative + text entry |
| Pure physics “balance the mobile” | Continuous simulation as the point |
| Large jigsaw | Too many pieces; different UX |
| Chess mate-in-2 as a “puzzle app” | Needs full chess rules + piece knowledge |

---

## Endless mapping (all 25 IN)

| Kind IDs | Prefer | Notes |
|---|---|---|
| A01–A06, A12 | **Coin engine** configs / goals | First infinite family |
| A07–A11 | **Stick engine** graphs | Many start/goal graphs |
| B01–B05 | **Jump/peg engine** boards | Seeded hole layouts |
| B06 | **Parked** | Out of stream |
| C01–C04 | **Packing engine** | Many trays/silhouettes |
| D01–D02 | **Toggle engine** | Random solvable patterns |
| D03–D04 | **Parked** | Out of stream — no folk cameos |

First implementation slice (when build is requested): coin engine + forward stream + `localStorage` resume — not a fixed list of 12 one-offs.

---

## Spec fields for each module (when implementing later)

```text
id, title, pack, difficultyBand
primitives[]
deal(seed) -> { initialState, rulesText, meta }
legalMove(state, action) -> bool
apply(state, action) -> state
isSolved(state) -> bool
serialize(state) / deserialize(data)
tags[]
```

No puzzle-specific chrome beyond `rulesText` + board rendering inside the shared primitives. No “previous puzzle” API.

---

## How this list was filtered

- Prefer folk/classic recreational puzzles (clear rules, easy to re-theme)  
- Prefer small boards so one viewport stays calm  
- Prefer geometry and jump over language and trivia  
- Cap Pack D so the product doesn’t become a ferry anthology  
- Near-duplicates collapsed (many stick puzzles share one module with different start/goal data)

---

## Next curation steps (optional)

1. ~~Lock coin / stick / jump laws~~ → `PLAN.md`.  
2. ~~Atmosphere / Again-only / dead-end policy~~ → `PLAN.md`.  
3. **v1.1:** diagonal sticks + true A11.  
4. Author ASCII/SVG start+goal diagrams per active IN row.  
5. Tag each with `estMoves` after hand-solving once.  
6. Folk one-offs stay parked (no cameo scheduler).
