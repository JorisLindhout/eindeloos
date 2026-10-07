import { describe, expect, it } from 'vitest';
import type { Band } from '../core/types.ts';
import { BOARDS } from './jump.boards.ts';
import { hopPar, jump, pegJumps, pegSolvable, type HopState, type PegState } from './jump.ts';

const BANDS: Band[] = [0, 1, 2];
const SEEDS = Array.from({ length: 80 }, (_, i) => 31 + i * 15485863);

describe('jump engine', () => {
	it('deals deterministically', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS.slice(0, 10)) {
				expect(jump.deal(seed, band)).toEqual(jump.deal(seed, band));
			}
		}
	});

	it('deals unsolved, solvable boards', () => {
		for (const band of BANDS) {
			for (const seed of SEEDS) {
				const { initialState: s, meta } = jump.deal(seed, band);
				expect(jump.isSolved(s)).toBe(false);
				expect(jump.isUnsolvable(s)).toBe(false);
				if (s.mode === 'peg-remove') {
					expect(s.pegs.length).toBeGreaterThanOrEqual(3);
					expect(new Set(s.pegs.map((p) => p.hole)).size).toBe(s.pegs.length);
					expect(
						pegSolvable(
							s.board,
							s.pegs.map((p) => p.hole),
							s.mark
						)
					).toBe(true);
				} else {
					expect(meta.par).toBeGreaterThanOrEqual(4);
					expect(Number.isFinite(meta.par)).toBe(true);
				}
			}
		}
	});

	it('builds boards with symmetric jump lines', () => {
		for (const board of Object.values(BOARDS)) {
			const lines = new Set(board.lines.map((l) => l.join(',')));
			for (const [from, over, to] of board.lines)
				expect(lines.has(`${to},${over},${from}`)).toBe(true);
		}
		expect(BOARDS.plus.centre).not.toBeNull();
		expect(BOARDS.tri5.holes).toHaveLength(15);
	});

	it('jumps and removes', () => {
		const state: PegState = {
			mode: 'peg-remove',
			board: 'cross',
			pegs: [
				{ id: 0, hole: 0 },
				{ id: 1, hole: 1 }
			],
			mark: null,
			movesUsed: 0
		};
		const [only] = pegJumps(state, 0);
		expect(only).toBeDefined();
		const next = jump.apply(state, { type: 'jump', peg: 0, to: only.to });
		expect(next.mode === 'peg-remove' && next.pegs).toEqual([{ id: 0, hole: only.to }]);
		expect(jump.isSolved(next)).toBe(true);
		expect(jump.legalMove(state, { type: 'jump', peg: 1, to: 0 })).toBe(false);
	});

	it('knows a dead end', () => {
		const stuck: PegState = {
			mode: 'peg-remove',
			board: 'square',
			pegs: [
				{ id: 0, hole: 0 },
				{ id: 1, hole: 15 }
			],
			mark: null,
			movesUsed: 0
		};
		expect(jump.isUnsolvable(stuck)).toBe(true);
		expect(jump.deadEndText(stuck)).toBe('No jumps left.');

		const doomed: PegState = {
			...stuck,
			pegs: [
				{ id: 0, hole: 0 },
				{ id: 1, hole: 1 },
				{ id: 2, hole: 15 }
			]
		};
		expect(pegJumps(doomed, 0).length).toBeGreaterThan(0);
		expect(jump.isUnsolvable(doomed)).toBe(true);
		expect(jump.deadEndText(doomed)).toBe('Not from here.');

		const jammed: HopState = {
			mode: 'line-hop',
			length: 5,
			pieces: [
				{ id: 0, facing: 1, slot: 0 },
				{ id: 1, facing: 1, slot: 1 },
				{ id: 2, facing: -1, slot: 2 },
				{ id: 3, facing: -1, slot: 3 }
			],
			movesUsed: 4
		};
		expect(jump.isUnsolvable(jammed)).toBe(true);
		expect(jump.deadEndText(jammed)).toBe('No moves left.');
	});

	it('only walks forward, and only hops the other flock', () => {
		const state: HopState = {
			mode: 'line-hop',
			length: 5,
			pieces: [
				{ id: 0, facing: 1, slot: 0 },
				{ id: 1, facing: 1, slot: 1 },
				{ id: 2, facing: -1, slot: 3 },
				{ id: 3, facing: -1, slot: 4 }
			],
			movesUsed: 0
		};
		expect(jump.legalMove(state, { type: 'hop', piece: 1 })).toBe(true);
		expect(jump.legalMove(state, { type: 'hop', piece: 2 })).toBe(true);
		expect(jump.legalMove(state, { type: 'hop', piece: 0 })).toBe(false);
		expect(jump.legalMove(state, { type: 'hop', piece: 3 })).toBe(false);
		// One short of the classic n(n+2): the hole need not end in the middle.
		expect(hopPar('RR_LL')).toBe(7);
		expect(hopPar('RRR_LLL')).toBe(14);
		expect(hopPar('RRLL_')).toBe(Infinity);
	});

	it('round-trips serialization and rejects junk', () => {
		for (const band of BANDS) {
			const { initialState } = jump.deal(SEEDS[2], band);
			const data = JSON.parse(JSON.stringify(jump.serialize(initialState)));
			expect(jump.deserialize(data)).toEqual(initialState);
		}
		expect(
			jump.deserialize({ mode: 'peg-remove', board: 'ferry', pegs: [], mark: null, movesUsed: 0 })
		).toBeNull();
	});
});
