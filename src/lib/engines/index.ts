import type { AnyEngine, EngineId } from '../core/types.ts';
import { coins } from './coins.ts';
import { jump } from './jump.ts';
import { sticks } from './sticks.ts';

export const ENGINES: Record<EngineId, AnyEngine> = {
	coins: coins as unknown as AnyEngine,
	sticks: sticks as unknown as AnyEngine,
	jump: jump as unknown as AnyEngine
};
