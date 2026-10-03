import { atmosphere } from './atmosphere.ts';
import { hashString, Rng } from './rng.ts';
import type { Band, DealPin, EngineId } from './types.ts';
import { STREAM_SALT } from './version.ts';

/** Engines in rotation. Order is part of the content version. */
export const ENGINE_ROTATION: readonly EngineId[] = ['coins', 'sticks', 'jump'];

/** calm → spike → calm */
const BREATH: readonly Band[] = [0, 0, 1, 0, 1, 2, 1, 0, 1, 1, 2, 0];
const ONBOARDING = 3;

function rawBag(block: number): EngineId[] {
	if (block === 0) {
		const [first, ...rest] = ENGINE_ROTATION;
		return [first, ...new Rng(hashString(`${STREAM_SALT}:bag:0`)).shuffle(rest)];
	}
	return new Rng(hashString(`${STREAM_SALT}:bag:${block}`)).shuffle(ENGINE_ROTATION);
}

/** Each block of the stream visits every engine once; no engine plays twice in a row. */
export function engineFor(n: number): EngineId {
	const size = ENGINE_ROTATION.length;
	const block = Math.floor(n / size);
	const bag = rawBag(block);
	if (block > 0 && size > 2 && bag[0] === rawBag(block - 1)[size - 1]) {
		[bag[0], bag[1]] = [bag[1], bag[0]];
	}
	return bag[n % size];
}

export function bandFor(n: number): Band {
	if (n < ONBOARDING) return 0;
	const base = BREATH[n % BREATH.length];
	const meaner = new Rng(hashString(`${STREAM_SALT}:mean:${n}`)).next() < atmosphere(n) * 0.5;
	return Math.min(2, base + (meaner ? 1 : 0)) as Band;
}

export function seedFor(n: number, engineId: EngineId): number {
	return hashString(`${STREAM_SALT}:${n}:${engineId}`);
}

export function pinFor(n: number): DealPin {
	const engineId = engineFor(n);
	return { engineId, seed: seedFor(n, engineId), band: bandFor(n) };
}
