import { describe, expect, it } from 'vitest';
import { loadSave, STORAGE_KEY, type SaveStorage } from '../core/persistence.ts';
import { pinFor } from '../core/stream.ts';
import type { HopState } from '../engines/jump.ts';
import { Game } from './game.svelte.ts';

function memoryStorage(): SaveStorage & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (k) => data.get(k) ?? null,
		setItem: (k, v) => void data.set(k, v),
		removeItem: (k) => void data.delete(k)
	};
}

function manualClock() {
	const queue: (() => void)[] = [];
	return {
		schedule: (fn: () => void) => void queue.push(fn),
		flush: () => queue.splice(0).forEach((fn) => fn())
	};
}

/** A two-piece strip one hop from swapped. */
const almost: HopState = {
	mode: 'line-hop',
	length: 3,
	pieces: [
		{ id: 0, facing: 1, slot: 0 },
		{ id: 1, facing: -1, slot: 1 }
	],
	movesUsed: 0
};

function seeded(n: number, state: unknown) {
	const storage = memoryStorage();
	const pin = pinFor(n);
	storage.setItem(
		STORAGE_KEY,
		JSON.stringify({
			contentVersion: 1,
			streamIndex: n,
			engineId: 'jump',
			seed: pin.seed,
			band: pin.band,
			state,
			updatedAt: 0
		})
	);
	return storage;
}

describe('game loop', () => {
	it('starts at the first cell and remembers it', () => {
		const storage = memoryStorage();
		const game = new Game(storage);
		game.load();
		expect(game.ready).toBe(true);
		expect(game.n).toBe(0);
		expect(game.pin.engineId).toBe('coins');
		expect(loadSave(storage)?.streamIndex).toBe(0);
	});

	it('ignores illegal moves', () => {
		const game = new Game(memoryStorage());
		game.load();
		const before = game.state;
		expect(game.act({ type: 'nonsense' })).toBe(false);
		expect(game.state).toBe(before);
	});

	it('Again restores the dealt start and keeps the cell', () => {
		const storage = seeded(5, { ...almost, movesUsed: 3 });
		const game = new Game(storage);
		game.load();
		const key = game.dealKey;
		game.again();
		expect(game.n).toBe(5);
		expect(game.state).toEqual(game.deal.initialState);
		expect(game.dealKey).toBe(key + 1);
	});

	it('moves forward only on a solve, and commits it at once', () => {
		const storage = seeded(9, almost);
		const clock = manualClock();
		const game = new Game(storage, clock.schedule);
		game.load();
		expect(game.act({ type: 'hop', piece: 0 })).toBe(true);
		expect(game.settling).toBe(true);
		expect(loadSave(storage)?.streamIndex).toBe(10);
		expect(game.act({ type: 'hop', piece: 1 })).toBe(false);
		clock.flush();
		expect(game.settling).toBe(false);
		expect(game.n).toBe(10);
		expect(game.pin).toEqual(pinFor(10));
	});

	it('resumes mid-deal', () => {
		const storage = seeded(3, almost);
		const first = new Game(storage);
		first.load();
		const second = new Game(storage);
		second.load();
		expect(second.n).toBe(3);
		expect(second.state).toEqual(almost);
	});

	it('falls back to the dealt start when saved state is junk', () => {
		const game = new Game(seeded(2, { mode: 'ferry' }));
		game.load();
		expect(game.n).toBe(2);
		expect(game.state).toEqual(game.deal.initialState);
	});

	it('marks a dead end without advancing', () => {
		const stuck: HopState = {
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
		const game = new Game(seeded(4, stuck));
		game.load();
		expect(game.unsolvable).toBe(true);
		expect(game.n).toBe(4);
	});
});
