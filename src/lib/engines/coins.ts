import { COPY, sentence } from '../copy.ts';
import { Rng } from '../core/rng.ts';
import type { Band, Deal, Engine } from '../core/types.ts';
import {
	COIN_RECIPES,
	downTriangle,
	INVERT_PAR,
	SHAPES,
	upTriangle,
	type LatticeRecipe,
	type StripRecipe
} from './coins.goals.ts';
import {
	canonical,
	centre,
	DIRS,
	distance,
	isConnected,
	isContiguousLine,
	key,
	neighbours,
	rotate60,
	windowCells,
	type Cell
} from './hex.ts';

export type LatticeGoal =
	{ kind: 'line' } | { kind: 'shape'; target: string; rotate: boolean } | { kind: 'touchAll' };

export interface LatticeState {
	mode: 'lattice-touch2';
	radius: number;
	coins: Cell[];
	goal: LatticeGoal;
	budget: number | null;
	movesUsed: number;
	tint: number;
}

export interface StripPiece {
	id: number;
	color: 0 | 1;
	slot: number;
}

export interface StripState {
	mode: 'strip-slide';
	length: number;
	pieces: StripPiece[];
	movesUsed: number;
}

export type CoinState = LatticeState | StripState;

export type CoinAction =
	{ type: 'place'; coin: number; to: Cell } | { type: 'slide'; piece: number };

const TINTS = 4;

// ---------------------------------------------------------------------------
// Lattice law: move one coin to an empty cell where it touches at least two.

function touching(occupied: Set<string>, cell: Cell, ignore?: string): number {
	let count = 0;
	for (const n of neighbours(cell)) {
		const k = key(n);
		if (k !== ignore && occupied.has(k)) count++;
	}
	return count;
}

function inWindow(cell: Cell, radius: number): boolean {
	return distance(cell, [0, 0]) <= radius;
}

/** Legal landing cells for one coin. */
export function latticeTargets(state: LatticeState, coin: number): Cell[] {
	if (state.budget !== null && state.movesUsed >= state.budget) return [];
	const from = state.coins[coin];
	if (!from) return [];
	const occupied = new Set(state.coins.map(key));
	const ignore = key(from);
	const seen = new Set<string>();
	const out: Cell[] = [];
	for (const c of state.coins) {
		for (const n of neighbours(c)) {
			const k = key(n);
			if (seen.has(k) || occupied.has(k)) continue;
			seen.add(k);
			if (inWindow(n, state.radius) && touching(occupied, n, ignore) >= 2) out.push(n);
		}
	}
	return out;
}

export function latticeGoalHolds(coins: readonly Cell[], goal: LatticeGoal): boolean {
	switch (goal.kind) {
		case 'line':
			return isContiguousLine(coins);
		case 'shape':
			return canonical(coins, goal.rotate) === goal.target;
		case 'touchAll': {
			const occupied = new Set(coins.map(key));
			return coins.every((c) => touching(occupied, c, key(c)) >= 2);
		}
	}
}

/** Is the goal reachable within `depth` more moves? Small depths only. */
export function latticeSolvableWithin(state: LatticeState, depth: number): boolean {
	if (latticeGoalHolds(state.coins, state.goal)) return true;
	if (depth <= 0) return false;
	for (let i = 0; i < state.coins.length; i++) {
		for (const to of latticeTargets(state, i)) {
			const next = applyPlace(state, i, to);
			if (latticeSolvableWithin(next, depth - 1)) return true;
		}
	}
	return false;
}

function applyPlace(state: LatticeState, coin: number, to: Cell): LatticeState {
	const coins = state.coins.slice();
	coins[coin] = [to[0], to[1]];
	return { ...state, coins, movesUsed: state.movesUsed + 1 };
}

// ---------------------------------------------------------------------------
// Strip law: slide into the adjacent hole, or hop one coin into it.

function stripHole(state: StripState): number {
	const taken = new Set(state.pieces.map((p) => p.slot));
	for (let i = 0; i < state.length; i++) if (!taken.has(i)) return i;
	return -1;
}

export function stripTarget(state: StripState, pieceId: number): number | null {
	const piece = state.pieces.find((p) => p.id === pieceId);
	if (!piece) return null;
	const hole = stripHole(state);
	const gap = Math.abs(hole - piece.slot);
	return gap === 1 || gap === 2 ? hole : null;
}

function stripString(state: StripState): string {
	const slots = Array.from({ length: state.length }, () => '_');
	for (const p of state.pieces) slots[p.slot] = String(p.color);
	return slots.join('');
}

const stripSolved = (s: string): boolean => /^1*0*$/.test(s.replace('_', ''));

/** Fewest moves to swap sides from this arrangement (BFS; strips are tiny). */
export function stripPar(arrangement: string): number {
	if (stripSolved(arrangement)) return 0;
	const seen = new Set([arrangement]);
	let frontier = [arrangement];
	for (let depth = 1; frontier.length; depth++) {
		const next: string[] = [];
		for (const s of frontier) {
			const h = s.indexOf('_');
			for (const i of [h - 2, h - 1, h + 1, h + 2]) {
				if (i < 0 || i >= s.length) continue;
				const chars = s.split('');
				[chars[i], chars[h]] = [chars[h], chars[i]];
				const t = chars.join('');
				if (seen.has(t)) continue;
				if (stripSolved(t)) return depth;
				seen.add(t);
				next.push(t);
			}
		}
		frontier = next;
	}
	return Infinity;
}

// ---------------------------------------------------------------------------
// Dealing

interface LatticeSetup {
	coins: Cell[];
	goal: LatticeGoal;
	radius: number;
	budget: number | null;
	goalText: string;
	kind: string;
	par: number;
}

function randomRotation(cells: readonly Cell[], rng: Rng): Cell[] {
	let out = cells.slice();
	for (let i = rng.int(0, 5); i > 0; i--) out = out.map(rotate60);
	return out;
}

/**
 * Walk backwards from a solved arrangement. Reversing a legal move only needs the
 * moved coin to touch two in the *solved* position, so every result is solvable in
 * at most `steps` moves.
 */
function scramble(
	solved: readonly Cell[],
	goal: LatticeGoal,
	steps: number,
	radius: number,
	rng: Rng
): Cell[] | null {
	const window = windowCells(radius);
	for (let attempt = 0; attempt < 120; attempt++) {
		const coins = solved.map((c) => [c[0], c[1]] as Cell);
		const minAdjacent = goal.kind === 'touchAll' || rng.chance(0.3) ? 1 : 2;
		let lastMoved = -1;
		let ok = true;
		for (let step = 0; step < steps && ok; step++) {
			const occupied = new Set(coins.map(key));
			const movers = coins
				.map((_, i) => i)
				.filter((i) => i !== lastMoved && touching(occupied, coins[i], key(coins[i])) >= 2);
			if (!movers.length) {
				ok = false;
				break;
			}
			const mover = rng.pick(movers);
			const without = new Set(occupied);
			without.delete(key(coins[mover]));
			const spots = window.filter(
				(c) =>
					!occupied.has(key(c)) &&
					touching(without, c) >= minAdjacent &&
					distance(c, coins[mover]) > 1
			);
			if (!spots.length) {
				ok = false;
				break;
			}
			coins[mover] = rng.pick(spots);
			lastMoved = mover;
		}
		if (!ok || !isConnected(coins)) continue;
		const probe: LatticeState = {
			mode: 'lattice-touch2',
			radius,
			coins,
			goal,
			budget: null,
			movesUsed: 0,
			tint: 0
		};
		if (latticeGoalHolds(coins, goal)) continue;
		if (steps >= 2 && latticeSolvableWithin(probe, 1)) continue;
		return rng.shuffle(coins);
	}
	return null;
}

function setupLattice(recipe: LatticeRecipe, band: Band, rng: Rng): LatticeSetup | null {
	const radius = recipe.kind === 'invert' && recipe.side === 4 ? 4 : 3;
	const budgetFor = (steps: number) => (band === 0 ? null : steps);

	switch (recipe.kind) {
		case 'line': {
			const dir = rng.pick(DIRS);
			const solved = centre(
				Array.from({ length: recipe.coins }, (_, i) => [dir[0] * i, dir[1] * i] as Cell)
			);
			const goal: LatticeGoal = { kind: 'line' };
			const coins = scramble(solved, goal, recipe.scramble, radius, rng);
			return (
				coins && {
					coins,
					goal,
					radius,
					budget: budgetFor(recipe.scramble),
					goalText: COPY.coins.goals.line,
					kind: 'A01',
					par: recipe.scramble
				}
			);
		}
		case 'shape': {
			const shape = SHAPES[recipe.shape];
			const solved = centre(randomRotation(shape, rng));
			const goal: LatticeGoal = { kind: 'shape', target: canonical(shape, true), rotate: true };
			const coins = scramble(solved, goal, recipe.scramble, radius, rng);
			return (
				coins && {
					coins,
					goal,
					radius,
					budget: budgetFor(recipe.scramble),
					goalText: COPY.coins.goals.shapes[recipe.shape],
					kind: recipe.shape === 'ring' ? 'A12' : 'A02',
					par: recipe.scramble
				}
			);
		}
		case 'touchAll': {
			const solved = centre(randomRotation(SHAPES[recipe.from], rng));
			const goal: LatticeGoal = { kind: 'touchAll' };
			const coins = scramble(solved, goal, recipe.scramble, radius, rng);
			return (
				coins && {
					coins,
					goal,
					radius,
					budget: budgetFor(recipe.scramble),
					goalText: COPY.coins.goals.touchAll,
					kind: 'A05',
					par: recipe.scramble
				}
			);
		}
		case 'invert': {
			const flip = rng.chance(0.5);
			const start = flip ? downTriangle(recipe.side) : upTriangle(recipe.side);
			const target = flip ? upTriangle(recipe.side) : downTriangle(recipe.side);
			return {
				coins: rng.shuffle(centre(start)),
				goal: { kind: 'shape', target: canonical(target, false), rotate: false },
				radius,
				budget: INVERT_PAR[recipe.side],
				goalText: COPY.coins.goals.invert,
				kind: 'A03',
				par: INVERT_PAR[recipe.side]
			};
		}
	}
}

function dealStrip(recipe: StripRecipe, band: Band, rng: Rng): Deal<StripState> {
	const length = recipe.left + recipe.right + 1;
	let arrangement = '0'.repeat(recipe.left) + '_' + '1'.repeat(recipe.right);
	if (recipe.shuffle) {
		for (let attempt = 0; attempt < 60; attempt++) {
			const candidate = rng.shuffle(arrangement.split('')).join('');
			if (stripPar(candidate) >= 5) {
				arrangement = candidate;
				break;
			}
		}
	}
	const pieces: StripPiece[] = [];
	arrangement.split('').forEach((ch, slot) => {
		if (ch !== '_') pieces.push({ id: pieces.length, color: ch === '0' ? 0 : 1, slot });
	});
	return {
		initialState: { mode: 'strip-slide', length, pieces, movesUsed: 0 },
		rulesText: COPY.coins.strip.rules,
		rulesTerse: COPY.coins.strip.rulesTerse,
		meta: { kind: 'A04', band, par: stripPar(arrangement) }
	};
}

function dealCoins(seed: number, band: Band): Deal<CoinState> {
	const rng = new Rng(seed);
	const recipe = rng.weighted(COIN_RECIPES[band]);
	if (recipe.kind === 'strip') return dealStrip(recipe, band, rng);

	const setup =
		setupLattice(recipe, band, rng) ??
		setupLattice({ kind: 'line', coins: 4, scramble: 2 }, 0, rng)!;
	const budgetText = setup.budget !== null && COPY.coins.moves(setup.budget);
	return {
		initialState: {
			mode: 'lattice-touch2',
			radius: setup.radius,
			coins: setup.coins,
			goal: setup.goal,
			budget: setup.budget,
			movesUsed: 0,
			tint: rng.int(0, TINTS - 1)
		},
		rulesText: sentence(COPY.coins.law, setup.goalText, budgetText),
		rulesTerse: sentence(setup.goalText, budgetText),
		meta: { kind: setup.kind, band, par: setup.par }
	};
}

// ---------------------------------------------------------------------------
// Serialization

function isCell(v: unknown): v is Cell {
	return Array.isArray(v) && v.length === 2 && v.every(Number.isInteger);
}

function deserializeCoins(data: unknown): CoinState | null {
	if (typeof data !== 'object' || data === null) return null;
	const d = data as Record<string, unknown>;
	if (!Number.isInteger(d.movesUsed)) return null;
	if (d.mode === 'lattice-touch2') {
		const goal = d.goal as LatticeGoal | undefined;
		const goalOk =
			!!goal &&
			(goal.kind === 'line' ||
				goal.kind === 'touchAll' ||
				(goal.kind === 'shape' && typeof goal.target === 'string'));
		if (!Array.isArray(d.coins) || !d.coins.every(isCell) || !goalOk) return null;
		if (!Number.isInteger(d.radius)) return null;
		if (d.budget !== null && !Number.isInteger(d.budget)) return null;
		return data as LatticeState;
	}
	if (d.mode === 'strip-slide') {
		if (!Number.isInteger(d.length) || !Array.isArray(d.pieces)) return null;
		return data as StripState;
	}
	return null;
}

// ---------------------------------------------------------------------------

export const coins: Engine<CoinState, CoinAction> = {
	id: 'coins',
	title: 'Coins',
	pack: 'A',
	kinds: ['A01', 'A02', 'A03', 'A04', 'A05', 'A12'],
	primitives: ['drag', 'snap', 'tap-select', 'budget'],

	deal: dealCoins,

	legalMove(state, action) {
		if (state.mode === 'lattice-touch2') {
			if (action.type !== 'place') return false;
			return latticeTargets(state, action.coin).some(
				(c) => c[0] === action.to[0] && c[1] === action.to[1]
			);
		}
		if (action.type !== 'slide') return false;
		return stripTarget(state, action.piece) !== null;
	},

	apply(state, action) {
		if (!coins.legalMove(state, action)) return state;
		if (state.mode === 'lattice-touch2' && action.type === 'place') {
			return applyPlace(state, action.coin, action.to);
		}
		if (state.mode === 'strip-slide' && action.type === 'slide') {
			const hole = stripTarget(state, action.piece)!;
			return {
				...state,
				pieces: state.pieces.map((p) => (p.id === action.piece ? { ...p, slot: hole } : p)),
				movesUsed: state.movesUsed + 1
			};
		}
		return state;
	},

	isSolved(state) {
		if (state.mode === 'strip-slide') return stripSolved(stripString(state));
		return latticeGoalHolds(state.coins, state.goal);
	},

	isUnsolvable(state) {
		if (state.mode === 'strip-slide' || coins.isSolved(state)) return false;
		if (state.budget !== null && state.movesUsed >= state.budget) return true;
		return state.coins.every((_, i) => latticeTargets(state, i).length === 0);
	},

	deadEndText(state) {
		if (state.mode === 'lattice-touch2' && state.budget !== null) {
			if (state.movesUsed >= state.budget) return COPY.coins.deadEnd.movesSpent;
		}
		return COPY.coins.deadEnd.noMoves;
	},

	serialize: (state) => structuredClone(state),
	deserialize: deserializeCoins
};
