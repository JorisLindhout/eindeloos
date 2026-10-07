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

/**
 * Pointer drag for one board piece at a time, in SVG user units.
 * Follows the pointer on `window`: boards repaint the held piece last, which moves its
 * element and drops any pointer capture, so element-level listeners would lose the drag.
 */
export class Drag<T> {
	item: T | null = $state(null);
	offset: Point = $state([0, 0]);
	moved = $state(false);

	#svg: SVGSVGElement | null = null;
	#start: Point = [0, 0];
	#pointer = -1;
	#onEnd: ((end: DragEnd<T>) => void) | null = null;

	/** Construct during component init; a board unmounted mid-drag drops its listeners. */
	constructor() {
		$effect(() => () => this.cancel());
	}

	begin(e: PointerEvent, svg: SVGSVGElement, item: T, onEnd: (end: DragEnd<T>) => void): void {
		if (e.button !== 0) return;
		this.cancel();
		this.#svg = svg;
		this.#start = svgPoint(svg, e);
		this.#pointer = e.pointerId;
		this.#onEnd = onEnd;
		this.item = item;
		window.addEventListener('pointermove', this.#move);
		window.addEventListener('pointerup', this.#up);
		window.addEventListener('pointercancel', this.#cancel);
	}

	cancel(): void {
		window.removeEventListener('pointermove', this.#move);
		window.removeEventListener('pointerup', this.#up);
		window.removeEventListener('pointercancel', this.#cancel);
		this.item = null;
		this.offset = [0, 0];
		this.moved = false;
		this.#onEnd = null;
		this.#pointer = -1;
	}

	#move = (e: PointerEvent) => {
		if (e.pointerId !== this.#pointer || !this.#svg) return;
		const [x, y] = svgPoint(this.#svg, e);
		const dx = x - this.#start[0];
		const dy = y - this.#start[1];
		if (!this.moved && Math.hypot(dx, dy) > TAP_SLOP) this.moved = true;
		if (this.moved) this.offset = [dx, dy];
	};

	#up = (e: PointerEvent) => {
		if (e.pointerId !== this.#pointer || this.item === null) return;
		const end = { item: this.item, moved: this.moved, offset: this.offset };
		const onEnd = this.#onEnd;
		this.#onEnd = null;
		// Boards derive their landing slots from the held item, so it stays set until onEnd returns.
		try {
			onEnd?.(end);
		} finally {
			if (this.#pointer === e.pointerId) this.cancel();
		}
	};

	#cancel = (e: PointerEvent) => {
		if (e.pointerId === this.#pointer) this.cancel();
	};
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
