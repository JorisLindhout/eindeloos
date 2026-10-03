import { CONTENT_VERSION } from './version.ts';
import type { Band, EngineId } from './types.ts';

export const STORAGE_KEY = 'eindeloos/v1';

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface SaveData {
	contentVersion: number;
	streamIndex: number;
	engineId: EngineId;
	seed: number;
	band: Band;
	state: unknown;
	updatedAt: number;
}

const ENGINE_IDS: readonly EngineId[] = ['coins', 'sticks', 'jump'];

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isNonNegativeInt(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function parseSave(raw: string | null): SaveData | null {
	if (!raw) return null;
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		return null;
	}
	if (!isRecord(data)) return null;
	const { contentVersion, streamIndex, engineId, seed, band, state, updatedAt } = data;
	if (!isNonNegativeInt(contentVersion)) return null;
	if (!isNonNegativeInt(streamIndex)) return null;
	if (typeof engineId !== 'string' || !ENGINE_IDS.includes(engineId as EngineId)) return null;
	if (!isNonNegativeInt(seed)) return null;
	if (band !== 0 && band !== 1 && band !== 2) return null;
	return {
		contentVersion,
		streamIndex,
		engineId: engineId as EngineId,
		seed,
		band,
		state: state ?? null,
		updatedAt: typeof updatedAt === 'number' ? updatedAt : 0
	};
}

export function loadSave(storage: SaveStorage | undefined): SaveData | null {
	if (!storage) return null;
	try {
		return parseSave(storage.getItem(STORAGE_KEY));
	} catch {
		return null;
	}
}

export function writeSave(
	storage: SaveStorage | undefined,
	data: Omit<SaveData, 'contentVersion' | 'updatedAt'>
): void {
	if (!storage) return;
	const record: SaveData = { ...data, contentVersion: CONTENT_VERSION, updatedAt: Date.now() };
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(record));
	} catch {
		// Storage full or blocked: the place simply forgets.
	}
}

export function clearSave(storage: SaveStorage | undefined): void {
	try {
		storage?.removeItem(STORAGE_KEY);
	} catch {
		// ignore
	}
}
