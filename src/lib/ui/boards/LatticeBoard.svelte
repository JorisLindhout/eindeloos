<script lang="ts">
	import { untrack } from 'svelte';
	import { COPY } from '../../copy.ts';
	import { latticeTargets, type CoinAction, type LatticeState } from '../../engines/coins.ts';
	import { key, toPoint, windowCells, type Cell } from '../../engines/hex.ts';
	import { Drag, nearest, type DragEnd } from '../drag.svelte.ts';
	import { PALETTES } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<LatticeState, CoinAction> = $props();

	const { piece } = PALETTES.coins;
	const drag = new Drag<number>();
	let selected: number | null = $state(null);
	let refused: number | null = $state(null);

	/**
	 * Frame the viewBox around the initial coin cluster's pixel centre so every deal starts
	 * dead-centre on screen, while keeping the window size fixed so pieces don't jump as you move.
	 */
	const initialCentre = untrack(() => {
		const pts = board.coins.map(toPoint);
		if (pts.length === 0) return [0, 0] as const;
		const xs = pts.map((p) => p[0]);
		const ys = pts.map((p) => p[1]);
		return [
			(Math.min(...xs) + Math.max(...xs)) / 2,
			(Math.min(...ys) + Math.max(...ys)) / 2
		] as const;
	});

	const viewBox = $derived.by(() => {
		const points = windowCells(board.radius).map(toPoint);
		const xs = points.map((p) => p[0]);
		const ys = points.map((p) => p[1]);
		const pad = 0.8;
		const w = Math.max(...xs) - Math.min(...xs) + pad * 2;
		const h = Math.max(...ys) - Math.min(...ys) + pad * 2;
		const [cx, cy] = initialCentre;
		return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
	});
	const holding = $derived(drag.item ?? selected);
	const targets = $derived(holding === null || locked ? [] : latticeTargets(board, holding));
	/** The cell a dragged coin would land on if released now. */
	const armed = $derived(drag.moved && drag.item !== null ? landing(drag.item, drag.offset) : null);
	/**
	 * Paint order: back to front by screen position, so each coin's side band and shadow
	 * fall behind the coins below it; the held coin last, so it lifts above everything.
	 */
	const order = $derived(
		board.coins
			.map((_, i) => i)
			.sort((a, b) => {
				if (a === holding || b === holding) return Number(a === holding) - Number(b === holding);
				const [ax, ay] = toPoint(board.coins[a]);
				const [bx, by] = toPoint(board.coins[b]);
				return ay - by || ax - bx;
			})
	);

	function refuse(coin: number) {
		refused = coin;
		setTimeout(() => {
			if (refused === coin) refused = null;
		}, 380);
	}

	function toggle(coin: number) {
		if (locked) return;
		selected = selected === coin ? null : coin;
	}

	function landing(coin: number, offset: [number, number]): Cell | null {
		const [x, y] = toPoint(board.coins[coin]);
		return nearest([x + offset[0], y + offset[1]], latticeTargets(board, coin), toPoint, 0.62);
	}

	function press(e: PointerEvent, coin: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, coin, (end) => release(coin, end));
	}

	function release(coin: number, end: DragEnd<number>) {
		if (!end.moved) return toggle(coin);
		selected = null;
		const to = landing(coin, end.offset);
		if (!to || !act({ type: 'place', coin, to })) refuse(coin);
	}

	function place(to: Cell) {
		if (selected === null) return;
		const coin = selected;
		selected = null;
		if (!act({ type: 'place', coin, to })) refuse(coin);
	}

	function position(coin: number): string {
		const [x, y] = toPoint(board.coins[coin]);
		const [dx, dy] = drag.item === coin ? drag.offset : [0, 0];
		return `translate(${x + dx}px, ${y + dy}px)`;
	}
</script>

<svg
	{viewBox}
	class="board-svg"
	role="group"
	aria-label={COPY.a11y.coins}
	data-testid="board-coins"
>
	{#each targets as cell (key(cell))}
		{@const [x, y] = toPoint(cell)}
		<g
			class={['target', armed && key(armed) === key(cell) && 'armed']}
			style:transform="translate({x}px, {y}px)"
			role="button"
			tabindex="0"
			aria-label={COPY.a11y.placeAt(key(cell))}
			onclick={() => place(cell)}
			onkeydown={(e) => onActivate(e, () => place(cell))}
		>
			<circle class="hit" r="0.46" />
			<circle class="dot" r="0.1" />
		</g>
	{/each}

	{#each order as coin (coin)}
		{@const cell = board.coins[coin]}
		<g
			class={[
				'piece',
				drag.item === coin && drag.moved && 'dragging',
				holding === coin && 'held',
				refused === coin && 'refuse'
			]}
			style:transform={position(coin)}
			role="button"
			tabindex="0"
			aria-label={COPY.a11y.coinAt(key(cell))}
			aria-pressed={selected === coin}
			onpointerdown={(e) => press(e, coin)}
			onkeydown={(e) => onActivate(e, () => toggle(coin))}
		>
			<ellipse class="shadow cast" cx="0.1" cy="0.2" rx="0.47" ry="0.45" />
			<g class="lift"><Coin tone={piece} /></g>
		</g>
	{/each}
</svg>
