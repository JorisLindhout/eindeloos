<script lang="ts">
	import { COPY } from '../../copy.ts';
	import { stripTarget, type CoinAction, type StripState } from '../../engines/coins.ts';
	import { Drag, type DragEnd } from '../drag.svelte.ts';
	import { PALETTES } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<StripState, CoinAction> = $props();

	const P = PALETTES.coins;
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

	function press(e: PointerEvent, piece: number, slot: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, piece, (end) => release(piece, slot, end));
	}

	function release(piece: number, slot: number, end: DragEnd<number>) {
		if (!end.moved) return slide(piece);
		const target = stripTarget(board, piece);
		const dropX = slot * SPACING + end.offset[0];
		if (target !== null && Math.abs(dropX - target * SPACING) < 0.6) slide(piece);
		else refuse(piece);
	}
</script>

<svg
	{viewBox}
	class="board-svg"
	role="group"
	aria-label={COPY.a11y.coinsInRow}
	data-testid="board-strip"
>
	{#each { length: board.length }, slot (slot)}
		<circle class="socket" cx={slot * SPACING} cy="0.12" r="0.5" fill={P.board.hole} />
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
			aria-label={COPY.a11y.coinInSlot(piece.color === 0 ? 'orange' : 'blue', piece.slot + 1)}
			onpointerdown={(e) => press(e, piece.id, piece.slot)}
			onkeydown={(e) => onActivate(e, () => slide(piece.id))}
		>
			<ellipse class="shadow cast" cx="0.1" cy="0.2" rx="0.47" ry="0.45" />
			<g class="lift"><Coin tone={piece.color === 0 ? P.accent : P.piece} /></g>
		</g>
	{/each}
</svg>
