import type { Band } from '../core/types.ts';
import { DIRS, rotate60, type Cell } from './hex.ts';

function triangle(side: number): Cell[] {
	const out: Cell[] = [];
	for (let r = 0; r < side; r++) {
		for (let q = 0; q < side - r; q++) out.push([q, r]);
	}
	return out;
}

export const SHAPES = {
	diamond: [
		[0, 0],
		[1, 0],
		[0, 1],
		[1, 1]
	] as Cell[],
	triangle: triangle(3),
	ring: DIRS.slice(),
	hexagon: [[0, 0] as Cell, ...DIRS]
} satisfies Record<string, Cell[]>;

export type ShapeName = keyof typeof SHAPES;

export const SHAPE_COPY: Record<ShapeName, string> = {
	diamond: 'Make a diamond.',
	triangle: 'Make a triangle.',
	ring: 'Make a ring.',
	hexagon: 'Make a hexagon.'
};

export const upTriangle = triangle;
export const downTriangle = (side: number): Cell[] => triangle(side).map(rotate60);

/**
 * Minimum moves to turn the triangle over under the touch-two law.
 * Verified by search in coins.spec.ts.
 */
export const INVERT_PAR: Record<number, number> = { 3: 2, 4: 3 };

export type LatticeRecipe =
	| { kind: 'line'; coins: number; scramble: number }
	| { kind: 'shape'; shape: ShapeName; scramble: number }
	| { kind: 'touchAll'; from: ShapeName; scramble: number }
	| { kind: 'invert'; side: 3 | 4 };

export type StripRecipe = { kind: 'strip'; left: number; right: number; shuffle: boolean };

export type CoinRecipe = LatticeRecipe | StripRecipe;

/** Weighted recipes per band. Kinds: A01 line, A02 shape, A03 invert, A04 strip, A05 touchAll, A12 ring. */
export const COIN_RECIPES: Record<Band, readonly (readonly [CoinRecipe, number])[]> = {
	0: [
		[{ kind: 'line', coins: 4, scramble: 2 }, 4],
		[{ kind: 'shape', shape: 'diamond', scramble: 2 }, 2],
		[{ kind: 'shape', shape: 'ring', scramble: 2 }, 2],
		[{ kind: 'touchAll', from: 'triangle', scramble: 2 }, 1],
		[{ kind: 'invert', side: 3 }, 1],
		[{ kind: 'strip', left: 2, right: 2, shuffle: false }, 1]
	],
	1: [
		[{ kind: 'line', coins: 5, scramble: 3 }, 3],
		[{ kind: 'shape', shape: 'triangle', scramble: 3 }, 2],
		[{ kind: 'shape', shape: 'ring', scramble: 3 }, 2],
		[{ kind: 'shape', shape: 'hexagon', scramble: 3 }, 2],
		[{ kind: 'touchAll', from: 'hexagon', scramble: 3 }, 1],
		[{ kind: 'strip', left: 3, right: 3, shuffle: false }, 1]
	],
	2: [
		[{ kind: 'line', coins: 6, scramble: 4 }, 2],
		[{ kind: 'shape', shape: 'hexagon', scramble: 4 }, 2],
		[{ kind: 'shape', shape: 'triangle', scramble: 4 }, 2],
		[{ kind: 'invert', side: 4 }, 2],
		[{ kind: 'strip', left: 3, right: 3, shuffle: true }, 1]
	]
};
