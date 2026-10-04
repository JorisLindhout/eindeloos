import type { Band } from '../core/types.ts';

export interface Hole {
	id: number;
	/** Render position in unit spacing. */
	x: number;
	y: number;
}

/** A jump from `from` over `over` into `to`. Both directions are listed. */
export type JumpLine = readonly [from: number, over: number, to: number];

export interface Board {
	name: BoardName;
	holes: Hole[];
	lines: JumpLine[];
	centre: number | null;
}

const MASKS = {
	cross: ['..#..', '..#..', '#####', '..#..', '..#..'],
	plus: ['.###.', '#####', '#####', '#####', '.###.'],
	square: ['####', '####', '####', '####']
} as const;

export type BoardName = keyof typeof MASKS | 'tri4' | 'tri5';

function gridBoard(name: keyof typeof MASKS): Board {
	const rows = MASKS[name];
	const holes: Hole[] = [];
	const at = new Map<string, number>();
	rows.forEach((row, y) =>
		[...row].forEach((ch, x) => {
			if (ch !== '#') return;
			at.set(`${x},${y}`, holes.length);
			holes.push({ id: holes.length, x, y });
		})
	);
	const lines: JumpLine[] = [];
	for (const h of holes) {
		for (const [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]) {
			const over = at.get(`${h.x + dx},${h.y + dy}`);
			const to = at.get(`${h.x + 2 * dx},${h.y + 2 * dy}`);
			if (over !== undefined && to !== undefined) lines.push([h.id, over, to]);
		}
	}
	const midX = (rows[0].length - 1) / 2;
	const midY = (rows.length - 1) / 2;
	const centre = at.get(`${midX},${midY}`) ?? null;
	return { name, holes, lines, centre };
}

function triangleBoard(name: 'tri4' | 'tri5', side: number): Board {
	const holes: Hole[] = [];
	const at = new Map<string, number>();
	for (let r = 0; r < side; r++) {
		for (let c = 0; c <= r; c++) {
			at.set(`${r},${c}`, holes.length);
			holes.push({ id: holes.length, x: c - r / 2 + (side - 1) / 2, y: (r * Math.sqrt(3)) / 2 });
		}
	}
	const lines: JumpLine[] = [];
	for (let r = 0; r < side; r++) {
		for (let c = 0; c <= r; c++) {
			for (const [dr, dc] of [
				[0, 1],
				[0, -1],
				[1, 0],
				[-1, 0],
				[1, 1],
				[-1, -1]
			]) {
				const from = at.get(`${r},${c}`)!;
				const over = at.get(`${r + dr},${c + dc}`);
				const to = at.get(`${r + 2 * dr},${c + 2 * dc}`);
				if (over !== undefined && to !== undefined) lines.push([from, over, to]);
			}
		}
	}
	return { name, holes, lines, centre: null };
}

export const BOARDS: Record<BoardName, Board> = {
	cross: gridBoard('cross'),
	plus: gridBoard('plus'),
	square: gridBoard('square'),
	tri4: triangleBoard('tri4', 4),
	tri5: triangleBoard('tri5', 5)
};

export type JumpRecipe =
	| { kind: 'peg'; board: BoardName; unjumps: readonly [number, number]; onMark: boolean }
	| { kind: 'hop'; right: number; left: number; shuffle: boolean };

/** Kinds: B01 cross, B02 plus on the mark, B05 triangle, B03/B04 hoppers. */
export const JUMP_RECIPES: Record<Band, readonly (readonly [JumpRecipe, number])[]> = {
	0: [
		[{ kind: 'peg', board: 'cross', unjumps: [3, 4], onMark: false }, 2],
		[{ kind: 'peg', board: 'tri4', unjumps: [3, 4], onMark: false }, 2],
		[{ kind: 'hop', right: 2, left: 2, shuffle: false }, 2]
	],
	1: [
		[{ kind: 'peg', board: 'tri5', unjumps: [5, 6], onMark: false }, 2],
		[{ kind: 'peg', board: 'square', unjumps: [5, 6], onMark: false }, 1],
		[{ kind: 'peg', board: 'plus', unjumps: [5, 6], onMark: true }, 2],
		[{ kind: 'hop', right: 3, left: 3, shuffle: false }, 2],
		[{ kind: 'hop', right: 3, left: 2, shuffle: true }, 1]
	],
	2: [
		[{ kind: 'peg', board: 'plus', unjumps: [7, 9], onMark: true }, 2],
		[{ kind: 'peg', board: 'tri5', unjumps: [7, 9], onMark: false }, 2],
		[{ kind: 'hop', right: 4, left: 4, shuffle: false }, 1],
		[{ kind: 'hop', right: 3, left: 3, shuffle: true }, 1]
	]
};
