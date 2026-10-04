<script lang="ts">
	import { latticeTargets, type CoinAction, type LatticeState } from '../../engines/coins.ts';
	import { key, toPoint, windowCells, type Cell } from '../../engines/hex.ts';
	import { Drag, nearest, type Point } from '../drag.svelte.ts';
	import { ENAMEL } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<LatticeState, CoinAction> = $props();
	const uid = $props.id();

	const drag = new Drag<number>();
	let selected: number | null = $state(null);
	let refused: number | null = $state(null);

	const enamel = $derived(ENAMEL[board.tint % ENAMEL.length]);
	const viewBox = $derived.by(() => {
		const points = windowCells(board.radius).map(toPoint);
		const xs = points.map((p) => p[0]);
		const ys = points.map((p) => p[1]);
		const pad = 0.8;
		const minX = Math.min(...xs) - pad;
		const minY = Math.min(...ys) - pad;
		return `${minX} ${minY} ${Math.max(...xs) + pad - minX} ${Math.max(...ys) + pad - minY}`;
	});
	const holding = $derived(drag.item ?? selected);
	const targets = $derived(holding === null || locked ? [] : latticeTargets(board, holding));
	/** Paint order: the held coin last, so it lifts above its neighbours. */
	const order = $derived(
		board.coins.map((_, i) => i).sort((a, b) => Number(a === holding) - Number(b === holding))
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

	function press(e: PointerEvent, coin: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, coin);
	}

	function release(coin: number) {
		const end = drag.end();
		if (!end) return;
		if (!end.moved) return toggle(coin);
		selected = null;
		const [x, y] = toPoint(board.coins[coin]);
		const drop: Point = [x + end.offset[0], y + end.offset[1]];
		const to = nearest(drop, latticeTargets(board, coin), toPoint, 0.62);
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

<svg {viewBox} class="board-svg" role="group" aria-label="Coins" data-testid="board-coins">
	<defs>
		<radialGradient id="{uid}-shadow">
			<stop offset="0.55" stop-color="#1d2b2a" stop-opacity="0.26" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0" />
		</radialGradient>
	</defs>

	{#each targets as cell (key(cell))}
		{@const [x, y] = toPoint(cell)}
		<g
			class="target"
			style:transform="translate({x}px, {y}px)"
			role="button"
			tabindex="0"
			aria-label="Place here"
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
			aria-label="Coin at {key(cell)}"
			aria-pressed={selected === coin}
			onpointerdown={(e) => press(e, coin)}
			onpointermove={(e) => drag.move(e)}
			onpointerup={() => release(coin)}
			onpointercancel={() => drag.cancel()}
			onkeydown={(e) => onActivate(e, () => toggle(coin))}
		>
			<ellipse class="shadow" cx="0.04" cy="0.12" rx="0.56" ry="0.52" fill="url(#{uid}-shadow)" />
			<g class="lift"><Coin {enamel} /></g>
		</g>
	{/each}
</svg>
