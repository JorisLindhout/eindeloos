import { Rng } from '../core/rng.ts';
import type { Band, Deal, Engine } from '../core/types.ts';
import { lowerWord, sentence, word } from './copy.ts';
import { STICK_RECIPES, type StickRecipe } from './sticks.goals.ts';

/**
 * Sticks lie on unit edges of a square grid of `width × height` cells.
 * `h:x,y` runs from point (x,y) to (x+1,y); `v:x,y` from (x,y) to (x,y+1).
 */
export type EdgeKey = string;

export type StickGoal =
	{ kind: 'squares'; count: number } | { kind: 'figure'; target: string; flip: 'h' | 'v' };

export interface Stick {
	id: number;
	edge: EdgeKey;
}

export interface StickState {
	mode: 'relocate' | 'remove';
	width: number;
	height: number;
	sticks: Stick[];
	budget: number;
	movesUsed: number;
	goal: StickGoal;
}

export type StickAction =
	{ type: 'move'; stick: number; to: EdgeKey } | { type: 'remove'; stick: number };

// ---------------------------------------------------------------------------
// Grid geometry

export interface ParsedEdge {
	dir: 'h' | 'v';
	x: number;
	y: number;
}

export function parseEdge(edge: EdgeKey): ParsedEdge {
	const [dir, rest] = edge.split(':');
	const [x, y] = rest.split(',').map(Number);
	return { dir: dir as 'h' | 'v', x, y };
}

export const edgeKey = (dir: 'h' | 'v', x: number, y: number): EdgeKey => `${dir}:${x},${y}`;

export function allEdges(width: number, height: number): EdgeKey[] {
	const out: EdgeKey[] = [];
	for (let y = 0; y <= height; y++) for (let x = 0; x < width; x++) out.push(edgeKey('h', x, y));
	for (let y = 0; y < height; y++) for (let x = 0; x <= width; x++) out.push(edgeKey('v', x, y));
	return out;
}

export function cellEdges(x: number, y: number): EdgeKey[] {
	return [edgeKey('h', x, y), edgeKey('h', x, y + 1), edgeKey('v', x, y), edgeKey('v', x + 1, y)];
}

function cellsOf(width: number, height: number): [number, number][] {
	const out: [number, number][] = [];
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out.push([x, y]);
	return out;
}

/** Complete unit squares in an edge set. */
export function squaresIn(edges: Set<EdgeKey>, width: number, height: number): [number, number][] {
	return cellsOf(width, height).filter(([x, y]) => cellEdges(x, y).every((e) => edges.has(e)));
}

/** Every stick is part of at least one complete square. */
export function noStrays(edges: Set<EdgeKey>, width: number, height: number): boolean {
	const covered = new Set(squaresIn(edges, width, height).flatMap(([x, y]) => cellEdges(x, y)));
	for (const e of edges) if (!covered.has(e)) return false;
	return true;
}

/** Translation-invariant fingerprint of an edge set. */
export function normalizeEdges(edges: Iterable<EdgeKey>): string {
	const parsed = [...edges].map(parseEdge);
	if (!parsed.length) return '';
	const minX = Math.min(...parsed.map((e) => e.x));
	const minY = Math.min(...parsed.map((e) => e.y));
	return parsed
		.map((e) => edgeKey(e.dir, e.x - minX, e.y - minY))
		.sort()
		.join(';');
}

function flipEdges(
	edges: Iterable<EdgeKey>,
	flip: 'h' | 'v',
	width: number,
	height: number
): EdgeKey[] {
	return [...edges].map((k) => {
		const e = parseEdge(k);
		if (flip === 'h') return edgeKey(e.dir, e.dir === 'h' ? width - 1 - e.x : width - e.x, e.y);
		return edgeKey(e.dir, e.x, e.dir === 'v' ? height - 1 - e.y : height - e.y);
	});
}

/** All placements of a normalized figure that fit on the grid. */
function placements(target: string, width: number, height: number): Set<EdgeKey>[] {
	if (!target) return [];
	const base = target.split(';').map(parseEdge);
	const out: Set<EdgeKey>[] = [];
	for (let dy = 0; dy <= height; dy++) {
		for (let dx = 0; dx <= width; dx++) {
			const moved = base.map((e) => ({ ...e, x: e.x + dx, y: e.y + dy }));
			const fits = moved.every((e) =>
				e.dir === 'h' ? e.x < width && e.y <= height : e.x <= width && e.y < height
			);
			if (fits) out.push(new Set(moved.map((e) => edgeKey(e.dir, e.x, e.y))));
		}
	}
	return out;
}

interface Outline {
	edges: Set<EdgeKey>;
	squares: number;
}

/** Every no-stray edge set on the grid: the union of some cells' outlines. */
function outlineSets(width: number, height: number): Outline[] {
	const cells = cellsOf(width, height);
	const out: Outline[] = [];
	for (let mask = 1; mask < 1 << cells.length; mask++) {
		const edges = new Set<EdgeKey>();
		cells.forEach(([x, y], i) => {
			if (mask & (1 << i)) for (const e of cellEdges(x, y)) edges.add(e);
		});
		out.push({ edges, squares: squaresIn(edges, width, height).length });
	}
	return out;
}

const outlineCache = new Map<string, Outline[]>();
function outlines(width: number, height: number): Outline[] {
	const k = `${width}x${height}`;
	if (!outlineCache.has(k)) outlineCache.set(k, outlineSets(width, height));
	return outlineCache.get(k)!;
}

function difference(a: Set<EdgeKey>, b: Set<EdgeKey>): number {
	let n = 0;
	for (const e of a) if (!b.has(e)) n++;
	return n;
}

/** Exact fewest moves from `edges` to any goal state under this mode. */
export function minMovesToGoal(
	edges: Set<EdgeKey>,
	mode: StickState['mode'],
	goal: StickGoal,
	width: number,
	height: number
): number {
	let best = Infinity;
	if (goal.kind === 'figure') {
		if (mode !== 'relocate') return Infinity;
		for (const placed of placements(goal.target, width, height)) {
			if (placed.size !== edges.size) continue;
			best = Math.min(best, difference(edges, placed));
		}
		return best;
	}
	for (const { edges: g, squares } of outlines(width, height)) {
		if (squares !== goal.count) continue;
		if (mode === 'relocate') {
			if (g.size === edges.size) best = Math.min(best, difference(edges, g));
		} else if (g.size <= edges.size && difference(g, edges) === 0) {
			best = Math.min(best, edges.size - g.size);
		}
	}
	return best;
}

export function goalHolds(state: StickState): boolean {
	const edges = new Set(state.sticks.map((s) => s.edge));
	if (state.goal.kind === 'figure') return normalizeEdges(edges) === state.goal.target;
	return (
		squaresIn(edges, state.width, state.height).length === state.goal.count &&
		noStrays(edges, state.width, state.height)
	);
}

/** Empty edges a stick may be placed on. */
export function emptyEdges(state: StickState): EdgeKey[] {
	const taken = new Set(state.sticks.map((s) => s.edge));
	return allEdges(state.width, state.height).filter((e) => !taken.has(e));
}

// ---------------------------------------------------------------------------
// Dealing

function randomPolyomino(
	rng: Rng,
	width: number,
	height: number,
	size: number
): [number, number][] {
	const cells: [number, number][] = [[rng.int(0, width - 1), rng.int(0, height - 1)]];
	const has = (x: number, y: number) => cells.some(([cx, cy]) => cx === x && cy === y);
	while (cells.length < size) {
		const frontier: [number, number][] = [];
		for (const [x, y] of cells) {
			for (const [dx, dy] of [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1]
			]) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx >= 0 && ny >= 0 && nx < width && ny < height && !has(nx, ny))
					frontier.push([nx, ny]);
			}
		}
		if (!frontier.length) break;
		cells.push(rng.pick(frontier));
	}
	return cells;
}

function outlineOf(cells: [number, number][]): Set<EdgeKey> {
	return new Set(cells.flatMap(([x, y]) => cellEdges(x, y)));
}

function endpoints(edge: EdgeKey): string[] {
	const { dir, x, y } = parseEdge(edge);
	return dir === 'h' ? [`${x},${y}`, `${x + 1},${y}`] : [`${x},${y}`, `${x},${y + 1}`];
}

interface StickSetup {
	edges: Set<EdgeKey>;
	goal: StickGoal;
	goalText: string;
	kind: string;
	budget: number;
}

function trySetup(recipe: StickRecipe, rng: Rng): StickSetup | null {
	const [width, height] = recipe.grid;
	const size = rng.int(recipe.cells[0], recipe.cells[1]);
	const poly = randomPolyomino(rng, width, height, size);
	if (poly.length < size) return null;
	const edges = outlineOf(poly);

	if (recipe.kind === 'figure') {
		const tails = allEdges(width, height).filter((e) => {
			if (edges.has(e)) return false;
			const points = new Set([...edges].flatMap(endpoints));
			return endpoints(e).some((p) => points.has(p));
		});
		const extra = rng.int(0, 1);
		for (let i = 0; i < extra && tails.length; i++) edges.add(rng.pick(tails));
		const flip = rng.pick(['h', 'v'] as const);
		const target = normalizeEdges(flipEdges(edges, flip, width, height));
		const goal: StickGoal = { kind: 'figure', target, flip };
		if (normalizeEdges(edges) === target) return null;
		const budget = minMovesToGoal(edges, 'relocate', goal, width, height);
		if (!recipe.budgets.includes(budget)) return null;
		return {
			edges,
			goal,
			goalText: flip === 'h' ? 'Face the other way.' : 'Upside down.',
			kind: 'A10',
			budget
		};
	}

	const current = squaresIn(edges, width, height).length;
	const options: [count: number, budget: number][] = [];
	for (let m = 1; m <= width * height; m++) {
		if (m === current) continue;
		const cost = minMovesToGoal(edges, recipe.kind, { kind: 'squares', count: m }, width, height);
		if (recipe.budgets.includes(cost)) options.push([m, cost]);
	}
	if (!options.length) return null;
	const [count, budget] = rng.pick(options);
	return {
		edges,
		goal: { kind: 'squares', count },
		goalText: `${word(count)} small square${count === 1 ? '' : 's'}.`,
		kind: recipe.kind === 'remove' ? 'A09' : budget >= 3 ? 'A08' : 'A07',
		budget
	};
}

/** A full 2×2 block, remove two: always has a three-square answer. */
const FALLBACK: StickRecipe = { kind: 'remove', grid: [2, 2], cells: [4, 4], budgets: [2] };

function dealSticks(seed: number, band: Band): Deal<StickState> {
	const rng = new Rng(seed);
	let recipe = rng.weighted(STICK_RECIPES[band]);
	let setup: StickSetup | null = null;
	for (let attempt = 0; attempt < 200 && !setup; attempt++) setup = trySetup(recipe, rng);
	if (!setup) {
		recipe = FALLBACK;
		while (!setup) setup = trySetup(recipe, rng);
	}
	const mode = recipe.kind === 'remove' ? 'remove' : 'relocate';
	const verb = mode === 'remove' ? 'Remove' : 'Move';
	const law = `${verb} ${lowerWord(setup.budget)}.`;
	const strays = setup.goal.kind === 'squares' && 'No strays.';
	const sticks = rng.shuffle([...setup.edges]).map((edge, id) => ({ id, edge }));
	return {
		initialState: {
			mode,
			width: recipe.grid[0],
			height: recipe.grid[1],
			sticks,
			budget: setup.budget,
			movesUsed: 0,
			goal: setup.goal
		},
		rulesText: sentence(law, setup.goalText, strays),
		rulesTerse: sentence(law, setup.goalText),
		meta: { kind: setup.kind, band, par: setup.budget }
	};
}

// ---------------------------------------------------------------------------

function deserializeSticks(data: unknown): StickState | null {
	if (typeof data !== 'object' || data === null) return null;
	const d = data as Record<string, unknown>;
	if (d.mode !== 'relocate' && d.mode !== 'remove') return null;
	for (const f of ['width', 'height', 'budget', 'movesUsed'] as const) {
		if (!Number.isInteger(d[f])) return null;
	}
	if (!Array.isArray(d.sticks)) return null;
	const sticksOk = d.sticks.every(
		(s) =>
			typeof s === 'object' &&
			s !== null &&
			Number.isInteger((s as Stick).id) &&
			/^[hv]:\d+,\d+$/.test((s as Stick).edge)
	);
	const goal = d.goal as StickGoal | undefined;
	const goalOk =
		!!goal &&
		((goal.kind === 'squares' && Number.isInteger(goal.count)) ||
			(goal.kind === 'figure' && typeof goal.target === 'string'));
	return sticksOk && goalOk ? (data as StickState) : null;
}

export const sticks: Engine<StickState, StickAction> = {
	id: 'sticks',
	title: 'Sticks',
	pack: 'A',
	kinds: ['A07', 'A08', 'A09', 'A10'],
	primitives: ['move-edge', 'remove-edge', 'tap-select', 'budget'],

	deal: dealSticks,

	legalMove(state, action) {
		if (state.movesUsed >= state.budget) return false;
		if (!state.sticks.some((s) => s.id === action.stick)) return false;
		if (action.type === 'remove') return state.mode === 'remove';
		return state.mode === 'relocate' && emptyEdges(state).includes(action.to);
	},

	apply(state, action) {
		if (!sticks.legalMove(state, action)) return state;
		const next =
			action.type === 'remove'
				? state.sticks.filter((s) => s.id !== action.stick)
				: state.sticks.map((s) => (s.id === action.stick ? { ...s, edge: action.to } : s));
		return { ...state, sticks: next, movesUsed: state.movesUsed + 1 };
	},

	isSolved: goalHolds,

	isUnsolvable(state) {
		if (goalHolds(state)) return false;
		const edges = new Set(state.sticks.map((s) => s.edge));
		const need = minMovesToGoal(edges, state.mode, state.goal, state.width, state.height);
		return need > state.budget - state.movesUsed;
	},

	deadEndText(state) {
		const left = state.budget - state.movesUsed;
		return left <= 0 ? 'Moves spent.' : `Not in ${lowerWord(left)}.`;
	},

	serialize: (state) => structuredClone(state),
	deserialize: deserializeSticks
};
