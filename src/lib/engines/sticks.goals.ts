import type { Band } from '../core/types.ts';

export interface StickRecipe {
	kind: 'relocate' | 'remove' | 'figure';
	grid: readonly [number, number];
	/** Size range of the starting polyomino. */
	cells: readonly [number, number];
	/** Acceptable exact move counts; the deal's budget is the one found. */
	budgets: readonly number[];
}

/** Weighted recipes per band. Kinds: A07/A08 relocate, A09 remove, A10 figure. */
export const STICK_RECIPES: Record<Band, readonly (readonly [StickRecipe, number])[]> = {
	0: [
		[{ kind: 'remove', grid: [3, 2], cells: [4, 5], budgets: [2] }, 3],
		[{ kind: 'relocate', grid: [3, 3], cells: [5, 6], budgets: [2] }, 3],
		[{ kind: 'relocate', grid: [4, 2], cells: [5, 7], budgets: [2] }, 2]
	],
	1: [
		[{ kind: 'relocate', grid: [3, 3], cells: [5, 7], budgets: [2, 3] }, 3],
		[{ kind: 'relocate', grid: [4, 2], cells: [4, 6], budgets: [3] }, 2],
		[{ kind: 'remove', grid: [3, 3], cells: [5, 7], budgets: [3] }, 2],
		[{ kind: 'figure', grid: [4, 3], cells: [3, 4], budgets: [2] }, 2]
	],
	2: [
		[{ kind: 'relocate', grid: [4, 3], cells: [5, 7], budgets: [3] }, 3],
		[{ kind: 'remove', grid: [4, 3], cells: [6, 8], budgets: [3] }, 1],
		[{ kind: 'figure', grid: [4, 3], cells: [4, 5], budgets: [3] }, 2]
	]
};
