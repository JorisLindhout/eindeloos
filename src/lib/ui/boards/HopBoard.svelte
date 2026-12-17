<script lang="ts">
	import { COPY } from '../../copy.ts';
	import { hopTarget, type HopState, type JumpAction } from '../../engines/jump.ts';
	import { Drag, type DragEnd } from '../drag.svelte.ts';
	import { PALETTES } from '../palette.ts';
	import FlockPiece from '../pieces/FlockPiece.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<HopState, JumpAction> = $props();

	const P = PALETTES.jump;
	const FLOCKS = [P.piece, P.accent];
	const SPACING = 1.08;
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

	function hop(piece: number) {
		if (locked) return;
		if (!act({ type: 'hop', piece })) refuse(piece);
	}

	function press(e: PointerEvent, piece: number, slot: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, piece, (end) => release(piece, slot, end));
	}

	function release(piece: number, slot: number, end: DragEnd<number>) {
		if (!end.moved) return hop(piece);
		const target = hopTarget(board, piece);
		const dropX = slot * SPACING + end.offset[0];
		if (target !== null && Math.abs(dropX - target * SPACING) < 0.6) hop(piece);
		else refuse(piece);
	}
</script>

<svg
	{viewBox}
	class="board-svg"
	role="group"
	aria-label={COPY.a11y.twoFlocks}
	data-testid="board-hop"
>
	{#each { length: board.length }, slot (slot)}
		<ellipse class="socket" cx={slot * SPACING} cy="0.22" rx="0.44" ry="0.16" fill={P.board.side} />
	{/each}

	{#each ordered as piece (piece.id)}
		{@const f = piece.facing}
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
			aria-label={f === 1 ? COPY.a11y.walksRight : COPY.a11y.walksLeft}
			onpointerdown={(e) => press(e, piece.id, piece.slot)}
			onkeydown={(e) => onActivate(e, () => hop(piece.id))}
		>
			<FlockPiece tone={FLOCKS[f === 1 ? 0 : 1]} facing={f} eye={P.ink} />
		</g>
	{/each}
</svg>
