import { describe, expect, it } from 'vitest';
import type { Band } from '../core/types.ts';
import {
	allEdges,
	cellEdges,
	emptyEdges,
	goalHolds,
	minMovesToGoal,
	sticks,
	type StickAction,
	type StickState
} from './sticks.ts';

const BANDS: Band[] = [0, 1, 2];
const SEEDS = Array.from({ length: 60 }, (_, i) => 77 + i * 104729);

function actions(state: StickState): StickAction[] {
	if (state.mode === 'remove') return state.sticks.map((s) => ({ type: 'remove', stick: s.id }));
	const empty = emptyEdges(state);
	return state.sticks.flatMap((s) =>
		empty.map((to) => ({ type: 'move' as const, stick: s.id, to }))
	);
}

/** Brute force: is the goal reachable in at most `depth` moves? Uses only the goal predicate. */
function bruteSolvable(state: StickState, depth: number): boolean {
	if (goalHolds(state)) return true;
	if (depth === 0) return false;
	return actions(state).some((a) => bruteSolvable(sticks.apply(state, a), depth - 1));
}

describe('stick engine', () => {
	it('deals deterministically', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS.slice(0, 10)) {
				expect(sticks.deal(seed, band)).toEqual(sticks.deal(seed, band));
			}
		}
	});

	it('deals boards that need exactly the budget', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS) {
				const { initialState: s, rulesText } = sticks.deal(seed, band);
				const edges = new Set(s.sticks.map((x) => x.edge));
				const grid = new Set(allEdges(s.width, s.height));
				expect(edges.size).toBe(s.sticks.length);
				expect([...edges].every((e) => grid.has(e))).toBe(true);
				expect(sticks.isSolved(s)).toBe(false);
				expect(sticks.isUnsolvable(s)).toBe(false);
				expect(minMovesToGoal(edges, s.mode, s.goal, s.width, s.height)).toBe(s.budget);
				expect(rulesText).toMatch(/^(Move|Remove) (two|three)\./);
			}
		}
	});

	it('agrees with brute force on two-move deals', () => {
		const checked = { relocate: 0, remove: 0 };
		for (const band of BANDS) {
			for (const seed of SEEDS) {
				const { initialState: s } = sticks.deal(seed, band);
				if (s.budget !== 2 || checked[s.mode] >= 6) continue;
				checked[s.mode]++;
				expect(bruteSolvable(s, 1)).toBe(false);
				expect(bruteSolvable(s, 2)).toBe(true);
			}
		}
		expect(checked.relocate).toBeGreaterThan(0);
		expect(checked.remove).toBeGreaterThan(0);
	}, 60_000);

	it('counts the classic 2×2 block correctly', () => {
		const block = new Set([0, 1].flatMap((x) => [0, 1].flatMap((y) => cellEdges(x, y))));
		expect(block.size).toBe(12);
		expect(minMovesToGoal(block, 'remove', { kind: 'squares', count: 3 }, 2, 2)).toBe(2);
		expect(minMovesToGoal(block, 'remove', { kind: 'squares', count: 2 }, 2, 2)).toBe(4);
		expect(minMovesToGoal(block, 'remove', { kind: 'squares', count: 1 }, 2, 2)).toBe(8);
	});

	it('enforces mode and budget', () => {
		const { initialState: s } = sticks.deal(SEEDS[0], 1);
		const stick = s.sticks[0].id;
		const occupied = s.sticks[1].edge;
		if (s.mode === 'relocate') {
			expect(sticks.legalMove(s, { type: 'remove', stick })).toBe(false);
			expect(sticks.legalMove(s, { type: 'move', stick, to: occupied })).toBe(false);
			expect(sticks.legalMove(s, { type: 'move', stick, to: emptyEdges(s)[0] })).toBe(true);
		} else {
			expect(sticks.legalMove(s, { type: 'remove', stick })).toBe(true);
		}
		const spent: StickState = { ...s, movesUsed: s.budget };
		expect(actions(spent).some((a) => sticks.legalMove(spent, a))).toBe(false);
		expect(sticks.isUnsolvable(spent)).toBe(true);
		expect(sticks.deadEndText(spent)).toBe('Moves spent.');
	});

	it('says how short it falls when moves remain but are too few', () => {
		const { initialState: s } = sticks.deal(SEEDS[0], 0);
		const short: StickState = { ...s, movesUsed: s.budget - 1 };
		expect(sticks.isUnsolvable(short)).toBe(true);
		expect(sticks.deadEndText(short)).toBe('Not in one.');
	});

	it('round-trips serialization and rejects junk', () => {
		for (const band of BANDS) {
			const { initialState } = sticks.deal(SEEDS[5], band);
			const data = JSON.parse(JSON.stringify(sticks.serialize(initialState)));
			expect(sticks.deserialize(data)).toEqual(initialState);
		}
		expect(sticks.deserialize(null)).toBeNull();
		expect(sticks.deserialize({ mode: 'relocate' })).toBeNull();
	});
});
