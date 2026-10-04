<script lang="ts">
	import { stripTarget, type CoinAction, type StripState } from '../../engines/coins.ts';
	import { Drag } from '../drag.svelte.ts';
	import { COOL, WARM } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<StripState, CoinAction> = $props();
	const uid = $props.id();

	const SPACING = 1.12;
	const drag = new Drag<number>();
	let refused: number | null = $state(null);

	/** Paint order: the held piece last, so it lifts above its neighbours. */
	const ordered = $derived(
		[...board.pieces].sort((a, b) => Number(a.id === drag.item) - Number(b.id === drag.item))
	);
	const viewBox = $derived(`-0.85 -0.95 ${(board.length - 1) * SPACING + 1.7} 1.9`);

	function refuse(piece: number) {
		refused = piece;
		setTimeout(() => {
			if (refused === piece) refused = null;
		}, 380);
	}

	function slide(piece: number) {
		if (locked) return;
		if (!act({ type: 'slide', piece })) refuse(piece);
	}

	function press(e: PointerEvent, piece: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, piece);
	}

	function release(piece: number, slot: number) {
		const end = drag.end();
		if (!end) return;
		if (!end.moved) return slide(piece);
		const target = stripTarget(board, piece);
		const dropX = slot * SPACING + end.offset[0];
		if (target !== null && Math.abs(dropX - target * SPACING) < 0.6) slide(piece);
		else refuse(piece);
	}
</script>

<svg {viewBox} class="board-svg" role="group" aria-label="Coins in a row" data-testid="board-strip">
	<defs>
		<radialGradient id="{uid}-shadow">
			<stop offset="0.55" stop-color="#1d2b2a" stop-opacity="0.26" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="{uid}-socket" cx="0.5" cy="0.35" r="0.7">
			<stop offset="0" stop-color="#1d2b2a" stop-opacity="0.16" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0.03" />
		</radialGradient>
	</defs>

	{#each { length: board.length }, slot (slot)}
		<ellipse
			class="socket"
			cx={slot * SPACING}
			cy="0.06"
			rx="0.5"
			ry="0.46"
			fill="url(#{uid}-socket)"
		/>
	{/each}

	{#each ordered as piece (piece.id)}
		{@const dx = drag.item === piece.id ? drag.offset[0] : 0}
		{@const dy = drag.item === piece.id ? drag.offset[1] : 0}
		<g
			class={[
				'piece',
				drag.item === piece.id && drag.moved && 'dragging',
				drag.item === piece.id && 'held',
				refused === piece.id && 'refuse'
			]}
			style:transform="translate({piece.slot * SPACING + dx}px, {dy}px)"
			role="button"
			tabindex="0"
			aria-label="{piece.color === 0 ? 'Warm' : 'Cool'} coin"
			onpointerdown={(e) => press(e, piece.id)}
			onpointermove={(e) => drag.move(e)}
			onpointerup={() => release(piece.id, piece.slot)}
			onpointercancel={() => drag.cancel()}
			onkeydown={(e) => onActivate(e, () => slide(piece.id))}
		>
			<ellipse class="shadow" cx="0.04" cy="0.12" rx="0.56" ry="0.52" fill="url(#{uid}-shadow)" />
			<g class="lift"><Coin enamel={piece.color === 0 ? WARM : COOL} /></g>
		</g>
	{/each}
</svg>
