import { describe, expect, it } from 'vitest';
import type { Band } from '../core/types.ts';
import {
	coins,
	latticeGoalHolds,
	latticeTargets,
	stripPar,
	type LatticeState,
	type StripState
} from './coins.ts';
import { downTriangle, INVERT_PAR, upTriangle } from './coins.goals.ts';
import { canonical, centre, distance, isConnected, key } from './hex.ts';

const BANDS: Band[] = [0, 1, 2];
const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);

/** Fewest moves to the goal, searching breadth-first up to `limit`. */
function minMoves(start: LatticeState, limit: number): number {
	const free: LatticeState = { ...start, budget: null };
	if (latticeGoalHolds(free.coins, free.goal)) return 0;
	const fingerprint = (s: LatticeState) => s.coins.map(key).sort().join('|');
	const seen = new Set([fingerprint(free)]);
	let frontier = [free];
	for (let depth = 1; depth <= limit; depth++) {
		const next: LatticeState[] = [];
		for (const s of frontier) {
			for (let i = 0; i < s.coins.length; i++) {
				for (const to of latticeTargets(s, i)) {
					const t = coins.apply(s, { type: 'place', coin: i, to }) as LatticeState;
					const f = fingerprint(t);
					if (seen.has(f)) continue;
					if (latticeGoalHolds(t.coins, t.goal)) return depth;
					seen.add(f);
					next.push(t);
				}
			}
		}
		frontier = next;
	}
	return Infinity;
}

describe('coin engine', () => {
	it('deals deterministically', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS.slice(0, 10)) {
				expect(coins.deal(seed, band)).toEqual(coins.deal(seed, band));
			}
		}
	});

	it('deals unsolved, compact, solvable lattice boards within par', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS) {
				const deal = coins.deal(seed, band);
				const state = deal.initialState;
				expect(coins.isSolved(state)).toBe(false);
				expect(deal.rulesText.length).toBeGreaterThan(0);
				if (state.mode !== 'lattice-touch2') {
					expect(deal.meta.par).toBeGreaterThan(0);
					expect(Number.isFinite(deal.meta.par)).toBe(true);
					continue;
				}
				expect(isConnected(state.coins)).toBe(true);
				expect(state.coins.every((c) => distance(c, [0, 0]) <= state.radius)).toBe(true);
				expect(new Set(state.coins.map(key)).size).toBe(state.coins.length);
				const par = deal.meta.par!;
				const best = minMoves(state, par);
				expect(best).toBeLessThanOrEqual(par);
				if (par >= 2) expect(best).toBeGreaterThanOrEqual(2);
			}
		}
	}, 60_000);

	it('has exact inversion pars', () => {
		for (const side of [3, 4] as const) {
			const state: LatticeState = {
				mode: 'lattice-touch2',
				radius: 4,
				coins: centre(upTriangle(side)),
				goal: { kind: 'shape', target: canonical(downTriangle(side), false), rotate: false },
				budget: null,
				movesUsed: 0,
				tint: 0
			};
			expect(minMoves(state, INVERT_PAR[side])).toBe(INVERT_PAR[side]);
		}
	});

	it('only lets a coin land where it touches two', () => {
		const state: LatticeState = {
			mode: 'lattice-touch2',
			radius: 3,
			coins: [
				[0, 0],
				[1, 0],
				[0, 1],
				[1, 1]
			],
			goal: { kind: 'line' },
			budget: null,
			movesUsed: 0,
			tint: 0
		};
		expect(coins.legalMove(state, { type: 'place', coin: 3, to: [1, 0] })).toBe(false);
		expect(coins.legalMove(state, { type: 'place', coin: 3, to: [3, -2] })).toBe(false);
		expect(coins.legalMove(state, { type: 'place', coin: 3, to: [-1, 1] })).toBe(true);
		const moved = coins.apply(state, { type: 'place', coin: 3, to: [-1, 1] });
		expect(moved.movesUsed).toBe(1);
		expect(coins.apply(state, { type: 'place', coin: 3, to: [1, 0] })).toBe(state);
	});

	it('stops and tells when the budget is spent', () => {
		const state: LatticeState = {
			mode: 'lattice-touch2',
			radius: 3,
			coins: [
				[0, 0],
				[1, 0],
				[0, 1],
				[1, 1]
			],
			goal: { kind: 'line' },
			budget: 1,
			movesUsed: 1,
			tint: 0
		};
		expect(latticeTargets(state, 0)).toEqual([]);
		expect(coins.isUnsolvable(state)).toBe(true);
		expect(coins.deadEndText(state)).toBe('Moves spent.');
	});

	it('slides and hops on the strip', () => {
		const state: StripState = {
			mode: 'strip-slide',
			length: 5,
			pieces: [
				{ id: 0, color: 0, slot: 0 },
				{ id: 1, color: 0, slot: 1 },
				{ id: 2, color: 1, slot: 3 },
				{ id: 3, color: 1, slot: 4 }
			],
			movesUsed: 0
		};
		expect(coins.legalMove(state, { type: 'slide', piece: 0 })).toBe(true);
		expect(coins.legalMove(state, { type: 'slide', piece: 3 })).toBe(true);
		expect(coins.legalMove(state, { type: 'slide', piece: 1 })).toBe(true);
		expect(stripPar('00_11')).toBeGreaterThan(0);
		expect(stripPar('11_00')).toBe(0);
		expect(coins.isUnsolvable(state)).toBe(false);
	});

	it('round-trips serialization and rejects junk', () => {
		for (const band of BANDS) {
			const { initialState } = coins.deal(SEEDS[3], band);
			const data = JSON.parse(JSON.stringify(coins.serialize(initialState)));
			expect(coins.deserialize(data)).toEqual(initialState);
		}
		expect(coins.deserialize(null)).toBeNull();
		expect(coins.deserialize({ mode: 'lattice-touch2', movesUsed: 0 })).toBeNull();
		expect(coins.deserialize({ mode: 'ferry', movesUsed: 0 })).toBeNull();
	});
});
