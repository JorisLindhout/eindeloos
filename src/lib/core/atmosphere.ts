import { hashString, Rng } from './rng.ts';
import { STREAM_SALT } from './version.ts';

/** Hundreds of solves before the place noticeably cools. */
export const ATMOSPHERE_TAU = 400;

/** 0 at the start, approaching 1 asymptotically. Never announced. */
export function atmosphere(n: number): number {
	return 1 - Math.exp(-Math.max(0, n) / ATMOSPHERE_TAU);
}

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

/** How far every world sinks toward dusk, at most. */
export const MAX_DIM = 28;

/** CSS custom properties for the stage. Each world slowly dims and greys; never announced. */
export function stageVars(n: number): Record<string, string> {
	return { '--dim': `${(atmosphere(n) * MAX_DIM).toFixed(1)}%` };
}

/** Length of the win settle before the next deal appears. */
export function settleMs(n: number): number {
	return Math.round(lerp(1400, 700, atmosphere(n)));
}

/** Whether this cell's rule line drops the move law and keeps only the goal. */
export function useTerseRules(n: number): boolean {
	const roll = new Rng(hashString(`${STREAM_SALT}:terse:${n}`)).next();
	return roll < atmosphere(n) * 0.85;
}
