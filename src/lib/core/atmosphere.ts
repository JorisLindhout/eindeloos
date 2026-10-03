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

/** CSS custom properties for the stage. Warm and full early; cooler and emptier later. */
export function stageVars(n: number): Record<string, string> {
	const a = atmosphere(n);
	return {
		'--sky-hue': lerp(38, 205, a).toFixed(1),
		'--sky-sat': `${lerp(62, 22, a).toFixed(1)}%`,
		'--sky-light': `${lerp(91, 86, a).toFixed(1)}%`,
		'--ground-hue': lerp(160, 200, a).toFixed(1),
		'--ground-sat': `${lerp(28, 12, a).toFixed(1)}%`,
		'--glow': lerp(0.55, 0.18, a).toFixed(3),
		'--grain': lerp(0.05, 0.11, a).toFixed(3)
	};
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
