/** Axial coordinates on a triangular lattice (each cell has six neighbours). */
export type Cell = readonly [q: number, r: number];

export const DIRS: readonly Cell[] = [
	[1, 0],
	[1, -1],
	[0, -1],
	[-1, 0],
	[-1, 1],
	[0, 1]
];

export const key = ([q, r]: Cell): string => `${q},${r}`;

export const add = (a: Cell, b: Cell): Cell => [a[0] + b[0], a[1] + b[1]];

export const sameCell = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];

export function distance(a: Cell, b: Cell): number {
	const dq = a[0] - b[0];
	const dr = a[1] - b[1];
	return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export function neighbours(c: Cell): Cell[] {
	return DIRS.map((d) => add(c, d));
}

/** All cells within `radius` steps of the origin. */
export function windowCells(radius: number): Cell[] {
	const out: Cell[] = [];
	for (let q = -radius; q <= radius; q++) {
		for (let r = -radius; r <= radius; r++) {
			if (distance([q, r], [0, 0]) <= radius) out.push([q, r]);
		}
	}
	return out;
}

/** Rotate 60° about the origin. */
export const rotate60 = ([q, r]: Cell): Cell => [0 - r, q + r];

/** Translation-invariant fingerprint. */
export function normalize(cells: readonly Cell[]): string {
	if (cells.length === 0) return '';
	const sorted = cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
	const [oq, or] = sorted[0];
	return sorted.map(([q, r]) => `${q - oq},${r - or}`).join(';');
}

/** Translation- and (optionally) rotation-invariant fingerprint. */
export function canonical(cells: readonly Cell[], rotate: boolean): string {
	if (!rotate) return normalize(cells);
	let best = normalize(cells);
	let current = cells.slice();
	for (let i = 1; i < 6; i++) {
		current = current.map(rotate60);
		const n = normalize(current);
		if (n < best) best = n;
	}
	return best;
}

/** Shift cells so their centroid sits near the origin. */
export function centre(cells: readonly Cell[]): Cell[] {
	const mq = Math.round(cells.reduce((s, c) => s + c[0], 0) / cells.length);
	const mr = Math.round(cells.reduce((s, c) => s + c[1], 0) / cells.length);
	return cells.map(([q, r]) => [q - mq, r - mr] as Cell);
}

export function isConnected(cells: readonly Cell[]): boolean {
	if (cells.length <= 1) return true;
	const set = new Set(cells.map(key));
	const seen = new Set<string>([key(cells[0])]);
	const stack: Cell[] = [cells[0]];
	while (stack.length) {
		const c = stack.pop()!;
		for (const n of neighbours(c)) {
			const k = key(n);
			if (set.has(k) && !seen.has(k)) {
				seen.add(k);
				stack.push(n);
			}
		}
	}
	return seen.size === set.size;
}

/** All cells on one lattice line with no gaps. */
export function isContiguousLine(cells: readonly Cell[]): boolean {
	if (cells.length <= 1) return true;
	const axes: ((c: Cell) => [number, number])[] = [
		([q, r]) => [r, q],
		([q, r]) => [q, r],
		([q, r]) => [-q - r, q]
	];
	for (const axis of axes) {
		const projected = cells.map(axis);
		if (!projected.every(([fixed]) => fixed === projected[0][0])) continue;
		const along = projected.map(([, a]) => a).sort((a, b) => a - b);
		if (along.every((v, i) => i === 0 || v === along[i - 1] + 1)) return true;
	}
	return false;
}

/** Pixel position (pointy-top layout) for a unit spacing between touching centres. */
export function toPoint([q, r]: Cell): [number, number] {
	return [q + r / 2, (r * Math.sqrt(3)) / 2];
}
