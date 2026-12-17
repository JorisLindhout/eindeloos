import { COPY, sentence } from '../copy.ts';
import { Rng } from '../core/rng.ts';
import type { Band, Deal, Engine } from '../core/types.ts';
import { BOARDS, JUMP_RECIPES, type BoardName, type JumpRecipe } from './jump.boards.ts';

export interface Peg {
	id: number;
	hole: number;
}

export interface PegState {
	mode: 'peg-remove';
	board: BoardName;
	pegs: Peg[];
	/** Hole the last peg must end on, if any. */
	mark: number | null;
	movesUsed: number;
}

export interface Hopper {
	id: number;
	/** +1 walks right, -1 walks left. */
	facing: 1 | -1;
	slot: number;
}

export interface HopState {
	mode: 'line-hop';
	length: number;
	pieces: Hopper[];
	movesUsed: number;
}

export type JumpState = PegState | HopState;

export type JumpAction = { type: 'jump'; peg: number; to: number } | { type: 'hop'; piece: number };

// ---------------------------------------------------------------------------
// Peg law: jump an adjacent peg into an empty hole along a line; remove it.

/** Destinations and the peg each would remove, for one peg. */
export function pegJumps(state: PegState, pegId: number): { to: number; over: number }[] {
	const peg = state.pegs.find((p) => p.id === pegId);
	if (!peg) return [];
	const occupied = new Set(state.pegs.map((p) => p.hole));
	return BOARDS[state.board].lines
		.filter(([from, over, to]) => from === peg.hole && occupied.has(over) && !occupied.has(to))
		.map(([, over, to]) => ({ to, over }));
}

function maskOf(holes: Iterable<number>): number {
	let m = 0;
	for (const h of holes) m |= 1 << h;
	return m;
}

function popcount(m: number): number {
	let n = 0;
	while (m) {
		m &= m - 1;
		n++;
	}
	return n;
}

/** Exact: can these pegs still finish? Memoized DFS over hole bitmasks. */
export function pegSolvable(
	board: BoardName,
	holes: Iterable<number>,
	mark: number | null
): boolean {
	const { lines } = BOARDS[board];
	const memo = new Map<number, boolean>();
	const solve = (m: number): boolean => {
		if (popcount(m) === 1) return mark === null || m === 1 << mark;
		const cached = memo.get(m);
		if (cached !== undefined) return cached;
		let ok = false;
		for (const [from, over, to] of lines) {
			if (m & (1 << from) && m & (1 << over) && !(m & (1 << to))) {
				if (solve((m & ~(1 << from) & ~(1 << over)) | (1 << to))) {
					ok = true;
					break;
				}
			}
		}
		memo.set(m, ok);
		return ok;
	};
	return solve(maskOf(holes));
}

function pegSolved(state: PegState): boolean {
	return state.pegs.length === 1 && (state.mark === null || state.pegs[0].hole === state.mark);
}

// ---------------------------------------------------------------------------
// Hop law: walk forward into the hole, or hop one opposing piece into it.

export function hopTarget(state: HopState, pieceId: number): number | null {
	const piece = state.pieces.find((p) => p.id === pieceId);
	if (!piece) return null;
	const at = new Map(state.pieces.map((p) => [p.slot, p]));
	const ahead = piece.slot + piece.facing;
	const beyond = piece.slot + 2 * piece.facing;
	const inside = (s: number) => s >= 0 && s < state.length;
	if (inside(ahead) && !at.has(ahead)) return ahead;
	const blocker = at.get(ahead);
	if (blocker && blocker.facing !== piece.facing && inside(beyond) && !at.has(beyond))
		return beyond;
	return null;
}

function hopString(state: HopState): string {
	const slots = Array.from({ length: state.length }, () => '_');
	for (const p of state.pieces) slots[p.slot] = p.facing === 1 ? 'R' : 'L';
	return slots.join('');
}

const hopSolved = (s: string): boolean => /^L*R*$/.test(s.replace('_', ''));

function hopNeighbours(s: string): string[] {
	const out: string[] = [];
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (ch === '_') continue;
		const f = ch === 'R' ? 1 : -1;
		const a = i + f;
		const b = i + 2 * f;
		let dest = -1;
		if (s[a] === '_') dest = a;
		else if (s[a] && s[a] !== '_' && s[a] !== ch && s[b] === '_') dest = b;
		if (dest < 0) continue;
		const chars = s.split('');
		chars[dest] = ch;
		chars[i] = '_';
		out.push(chars.join(''));
	}
	return out;
}

/** Fewest moves to swap sides, or Infinity if it cannot be done. */
export function hopPar(arrangement: string): number {
	if (hopSolved(arrangement)) return 0;
	const seen = new Set([arrangement]);
	let frontier = [arrangement];
	for (let depth = 1; frontier.length; depth++) {
		const next: string[] = [];
		for (const s of frontier) {
			for (const t of hopNeighbours(s)) {
				if (seen.has(t)) continue;
				if (hopSolved(t)) return depth;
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

function dealPeg(
	recipe: Extract<JumpRecipe, { kind: 'peg' }>,
	band: Band,
	rng: Rng
): Deal<PegState> {
	const board = BOARDS[recipe.board];
	const want = rng.int(recipe.unjumps[0], recipe.unjumps[1]);
	let best: Set<number> = new Set();
	let mark: number | null = null;
	for (let attempt = 0; attempt < 60; attempt++) {
		const finish = recipe.onMark && board.centre !== null ? board.centre : rng.pick(board.holes).id;
		const pegs = new Set([finish]);
		for (let step = 0; step < want; step++) {
			const options = board.lines.filter(
				([from, over, to]) => pegs.has(to) && !pegs.has(from) && !pegs.has(over)
			);
			if (!options.length) break;
			const [from, over, to] = rng.pick(options);
			pegs.delete(to);
			pegs.add(from);
			pegs.add(over);
		}
		if (pegs.size > best.size) {
			best = pegs;
			mark = recipe.onMark ? finish : null;
		}
		if (pegs.size === want + 1) break;
	}
	const pegs = rng.shuffle([...best]).map((hole, id) => ({ id, hole }));
	const goal = mark === null ? COPY.jump.peg.goal : COPY.jump.peg.goalMarked;
	const kind = recipe.board === 'plus' ? 'B02' : recipe.board.startsWith('tri') ? 'B05' : 'B01';
	return {
		initialState: { mode: 'peg-remove', board: recipe.board, pegs, mark, movesUsed: 0 },
		rulesText: sentence(COPY.jump.peg.law, goal),
		rulesTerse: goal,
		meta: { kind, band, par: pegs.length - 1 }
	};
}

function dealHop(
	recipe: Extract<JumpRecipe, { kind: 'hop' }>,
	band: Band,
	rng: Rng
): Deal<HopState> {
	let arrangement = 'R'.repeat(recipe.right) + '_' + 'L'.repeat(recipe.left);
	if (recipe.shuffle) {
		for (let attempt = 0; attempt < 80; attempt++) {
			const candidate = rng.shuffle(arrangement.split('')).join('');
			const par = hopPar(candidate);
			if (par >= 4 && Number.isFinite(par)) {
				arrangement = candidate;
				break;
			}
		}
	}
	const pieces: Hopper[] = [];
	[...arrangement].forEach((ch, slot) => {
		if (ch !== '_') pieces.push({ id: pieces.length, facing: ch === 'R' ? 1 : -1, slot });
	});
	return {
		initialState: { mode: 'line-hop', length: arrangement.length, pieces, movesUsed: 0 },
		rulesText: COPY.jump.hop.rules,
		rulesTerse: COPY.jump.hop.rulesTerse,
		meta: {
			kind: recipe.right + recipe.left > 6 ? 'B04' : 'B03',
			band,
			par: hopPar(arrangement)
		}
	};
}

function dealJump(seed: number, band: Band): Deal<JumpState> {
	const rng = new Rng(seed);
	const recipe = rng.weighted(JUMP_RECIPES[band]);
	return recipe.kind === 'peg' ? dealPeg(recipe, band, rng) : dealHop(recipe, band, rng);
}

// ---------------------------------------------------------------------------

function deserializeJump(data: unknown): JumpState | null {
	if (typeof data !== 'object' || data === null) return null;
	const d = data as Record<string, unknown>;
	if (!Number.isInteger(d.movesUsed)) return null;
	if (d.mode === 'peg-remove') {
		if (typeof d.board !== 'string' || !(d.board in BOARDS)) return null;
		if (!Array.isArray(d.pegs)) return null;
		if (d.mark !== null && !Number.isInteger(d.mark)) return null;
		return data as PegState;
	}
	if (d.mode === 'line-hop') {
		if (!Number.isInteger(d.length) || !Array.isArray(d.pieces)) return null;
		return data as HopState;
	}
	return null;
}

export const jump: Engine<JumpState, JumpAction> = {
	id: 'jump',
	title: 'Jump',
	pack: 'B',
	kinds: ['B01', 'B02', 'B03', 'B04', 'B05'],
	primitives: ['drag', 'tap-select', 'jump-remove'],

	deal: dealJump,

	legalMove(state, action) {
		if (state.mode === 'peg-remove') {
			if (action.type !== 'jump') return false;
			return pegJumps(state, action.peg).some((j) => j.to === action.to);
		}
		return action.type === 'hop' && hopTarget(state, action.piece) !== null;
	},

	apply(state, action) {
		if (!jump.legalMove(state, action)) return state;
		if (state.mode === 'peg-remove' && action.type === 'jump') {
			const { over } = pegJumps(state, action.peg).find((j) => j.to === action.to)!;
			return {
				...state,
				pegs: state.pegs
					.filter((p) => p.hole !== over)
					.map((p) => (p.id === action.peg ? { ...p, hole: action.to } : p)),
				movesUsed: state.movesUsed + 1
			};
		}
		if (state.mode === 'line-hop' && action.type === 'hop') {
			const to = hopTarget(state, action.piece)!;
			return {
				...state,
				pieces: state.pieces.map((p) => (p.id === action.piece ? { ...p, slot: to } : p)),
				movesUsed: state.movesUsed + 1
			};
		}
		return state;
	},

	isSolved(state) {
		return state.mode === 'peg-remove' ? pegSolved(state) : hopSolved(hopString(state));
	},

	isUnsolvable(state) {
		if (jump.isSolved(state)) return false;
		if (state.mode === 'peg-remove') {
			return !pegSolvable(
				state.board,
				state.pegs.map((p) => p.hole),
				state.mark
			);
		}
		return !Number.isFinite(hopPar(hopString(state)));
	},

	deadEndText(state) {
		if (state.mode === 'peg-remove') {
			const canJump = state.pegs.some((p) => pegJumps(state, p.id).length > 0);
			return canJump ? COPY.jump.peg.deadEndBlocked : COPY.jump.peg.deadEndNoJumps;
		}
		const canMove = state.pieces.some((p) => hopTarget(state, p.id) !== null);
		return canMove ? COPY.jump.hop.deadEndBlocked : COPY.jump.hop.deadEndNoMoves;
	},

	serialize: (state) => structuredClone(state),
	deserialize: deserializeJump
};
