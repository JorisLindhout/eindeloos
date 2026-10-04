export type Point = [x: number, y: number];

/** Client coordinates → the SVG's user units. */
export function svgPoint(svg: SVGSVGElement, e: PointerEvent): Point {
	const m = svg.getScreenCTM();
	if (!m) return [0, 0];
	const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
	return [p.x, p.y];
}

export interface DragEnd<T> {
	item: T;
	moved: boolean;
	offset: Point;
}

/** Below this travel (user units) a press counts as a tap. */
const TAP_SLOP = 0.14;

/** Pointer drag for one board piece at a time, in SVG user units. */
export class Drag<T> {
	item: T | null = $state(null);
	offset: Point = $state([0, 0]);

	#svg: SVGSVGElement | null = null;
	#start: Point = [0, 0];
	#moved = false;

	get moved(): boolean {
		return this.#moved;
	}

	begin(e: PointerEvent, svg: SVGSVGElement, item: T): void {
		if (e.button !== 0) return;
		this.#svg = svg;
		this.#start = svgPoint(svg, e);
		this.#moved = false;
		this.offset = [0, 0];
		this.item = item;
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
	}

	move(e: PointerEvent): void {
		if (this.item === null || !this.#svg) return;
		const [x, y] = svgPoint(this.#svg, e);
		const dx = x - this.#start[0];
		const dy = y - this.#start[1];
		if (!this.#moved && Math.hypot(dx, dy) > TAP_SLOP) this.#moved = true;
		if (this.#moved) this.offset = [dx, dy];
	}

	end(): DragEnd<T> | null {
		if (this.item === null) return null;
		const result = { item: this.item, moved: this.#moved, offset: this.offset };
		this.cancel();
		return result;
	}

	cancel(): void {
		this.item = null;
		this.offset = [0, 0];
		this.#moved = false;
	}
}

/** Nearest candidate within `reach`, or null. */
export function nearest<C>(
	point: Point,
	candidates: readonly C[],
	at: (c: C) => Point,
	reach: number
): C | null {
	let best: C | null = null;
	let bestD = reach;
	for (const c of candidates) {
		const [x, y] = at(c);
		const d = Math.hypot(x - point[0], y - point[1]);
		if (d < bestD) {
			bestD = d;
			best = c;
		}
	}
	return best;
}
