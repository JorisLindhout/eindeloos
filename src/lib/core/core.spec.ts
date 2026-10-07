import { describe, expect, it } from 'vitest';
import { atmosphere, settleMs, stageVars } from './atmosphere.ts';
import {
	clearSave,
	loadSave,
	parseSave,
	STORAGE_KEY,
	writeSave,
	type SaveStorage
} from './persistence.ts';
import { hashString, Rng } from './rng.ts';
import { bandFor, ENGINE_ROTATION, engineFor, pinFor, seedFor } from './stream.ts';
import { CONTENT_VERSION } from './version.ts';

function memoryStorage(): SaveStorage & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (k) => data.get(k) ?? null,
		setItem: (k, v) => void data.set(k, v),
		removeItem: (k) => void data.delete(k)
	};
}

describe('rng', () => {
	it('hashes deterministically', () => {
		expect(hashString('eindeloos')).toBe(hashString('eindeloos'));
		expect(hashString('eindeloos')).not.toBe(hashString('eindeloos '));
	});

	it('replays the same sequence for the same seed', () => {
		const a = new Rng(42);
		const b = new Rng(42);
		const seqA = Array.from({ length: 20 }, () => a.next());
		const seqB = Array.from({ length: 20 }, () => b.next());
		expect(seqA).toEqual(seqB);
		expect(seqA.every((x) => x >= 0 && x < 1)).toBe(true);
	});

	it('keeps int within bounds', () => {
		const rng = new Rng(7);
		for (let i = 0; i < 500; i++) {
			const v = rng.int(2, 5);
			expect(v >= 2 && v <= 5).toBe(true);
		}
	});
});

describe('stream', () => {
	it('is a pure function of n', () => {
		for (let n = 0; n < 200; n++) {
			expect(pinFor(n)).toEqual(pinFor(n));
			expect(seedFor(n, 'coins')).toBe(seedFor(n, 'coins'));
		}
	});

	it('opens with coins', () => {
		expect(engineFor(0)).toBe('coins');
	});

	it('never plays the same engine twice in a row', () => {
		for (let n = 1; n < 3000; n++) {
			expect(engineFor(n)).not.toBe(engineFor(n - 1));
		}
	});

	it('visits every engine in each block', () => {
		const size = ENGINE_ROTATION.length;
		for (let block = 0; block < 100; block++) {
			const seen = new Set(Array.from({ length: size }, (_, i) => engineFor(block * size + i)));
			expect(seen.size).toBe(size);
		}
	});

	it('keeps bands in range and starts calm', () => {
		expect([0, 1, 2].map(bandFor)).toEqual([0, 0, 0]);
		for (let n = 0; n < 2000; n++) expect([0, 1, 2]).toContain(bandFor(n));
	});

	it('gets meaner later on average', () => {
		const mean = (from: number) =>
			Array.from({ length: 600 }, (_, i) => bandFor(from + i)).reduce<number>((s, b) => s + b, 0) /
			600;
		expect(mean(5000)).toBeGreaterThan(mean(10));
	});
});

describe('atmosphere', () => {
	it('rises asymptotically from zero', () => {
		expect(atmosphere(0)).toBe(0);
		expect(atmosphere(100)).toBeLessThan(atmosphere(1000));
		expect(atmosphere(100000)).toBeLessThanOrEqual(1);
	});

	it('shortens the win settle over time', () => {
		expect(settleMs(0)).toBeGreaterThan(settleMs(2000));
	});

	it('dims the stage slowly and never fully', () => {
		expect(stageVars(0)['--dim']).toBe('0.0%');
		expect(parseFloat(stageVars(400)['--dim'])).toBeCloseTo(17.7, 1);
		expect(parseFloat(stageVars(1e6)['--dim'])).toBeLessThanOrEqual(28);
	});
});

describe('persistence', () => {
	const base = {
		streamIndex: 4,
		engineId: 'sticks' as const,
		seed: 123,
		band: 1 as const,
		state: { a: 1 }
	};

	it('round-trips a save', () => {
		const storage = memoryStorage();
		writeSave(storage, base);
		const loaded = loadSave(storage);
		expect(loaded).toMatchObject({ ...base, contentVersion: CONTENT_VERSION });
	});

	it('rejects corrupt or foreign data', () => {
		expect(parseSave(null)).toBeNull();
		expect(parseSave('{not json')).toBeNull();
		expect(parseSave('[]')).toBeNull();
		expect(parseSave(JSON.stringify({ ...base, contentVersion: 1, engineId: 'ferry' }))).toBeNull();
		expect(parseSave(JSON.stringify({ ...base, contentVersion: 1, streamIndex: -1 }))).toBeNull();
		expect(parseSave(JSON.stringify({ ...base, contentVersion: 1, band: 3 }))).toBeNull();
	});

	it('clears', () => {
		const storage = memoryStorage();
		writeSave(storage, base);
		clearSave(storage);
		expect(storage.data.has(STORAGE_KEY)).toBe(false);
	});

	it('survives a throwing storage', () => {
		const broken: SaveStorage = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			},
			removeItem: () => {
				throw new Error('blocked');
			}
		};
		expect(loadSave(broken)).toBeNull();
		expect(() => writeSave(broken, base)).not.toThrow();
		expect(() => clearSave(broken)).not.toThrow();
	});
});
