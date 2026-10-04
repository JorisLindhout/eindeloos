<script lang="ts">
	import { hopTarget, type HopState, type JumpAction } from '../../engines/jump.ts';
	import { Drag } from '../drag.svelte.ts';
	import { COOL, WARM } from '../palette.ts';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<HopState, JumpAction> = $props();
	const uid = $props.id();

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

	function press(e: PointerEvent, piece: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, piece);
	}

	function release(piece: number, slot: number) {
		const end = drag.end();
		if (!end) return;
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
	aria-label="Two flocks in a row"
	data-testid="board-hop"
>
	<defs>
		<radialGradient id="{uid}-shadow">
			<stop offset="0.55" stop-color="#1d2b2a" stop-opacity="0.26" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="{uid}-socket" cx="0.5" cy="0.35" r="0.7">
			<stop offset="0" stop-color="#1d2b2a" stop-opacity="0.15" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0.03" />
		</radialGradient>
		{#each [WARM, COOL] as enamel, i (i)}
			<radialGradient id="{uid}-body-{i}" cx="0.4" cy="0.3" r="0.8">
				<stop offset="0" stop-color={enamel.light} />
				<stop offset="0.45" stop-color={enamel.face} />
				<stop offset="1" stop-color={enamel.deep} />
			</radialGradient>
		{/each}
	</defs>

	{#each { length: board.length }, slot (slot)}
		<ellipse
			class="socket"
			cx={slot * SPACING}
			cy="0.2"
			rx="0.46"
			ry="0.2"
			fill="url(#{uid}-socket)"
		/>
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
			aria-label={f === 1 ? 'Walks right' : 'Walks left'}
			onpointerdown={(e) => press(e, piece.id)}
			onpointermove={(e) => drag.move(e)}
			onpointerup={() => release(piece.id, piece.slot)}
			onpointercancel={() => drag.cancel()}
			onkeydown={(e) => onActivate(e, () => hop(piece.id))}
		>
			<ellipse class="shadow" cx="0" cy="0.22" rx="0.46" ry="0.18" fill="url(#{uid}-shadow)" />
			<g class="lift">
				<g transform="rotate({f * 9})">
					<path
						d="M {-0.4 * f} 0.08 C {-0.42 * f} -0.3, {0.2 * f} -0.4, {0.38 * f} -0.08 L {0.5 *
							f} -0.02 L {0.38 * f} 0.06 C {0.3 * f} 0.24, {-0.3 * f} 0.28, {-0.4 * f} 0.08 Z"
						fill="url(#{uid}-body-{f === 1 ? 0 : 1})"
					/>
					<circle cx={0.2 * f} cy="-0.1" r="0.045" fill="#1d2b2a" />
					<ellipse
						cx={-0.08 * f}
						cy="-0.2"
						rx="0.14"
						ry="0.06"
						fill="#fff"
						opacity="0.45"
						transform="rotate({-18 * f} {-0.08 * f} -0.2)"
					/>
				</g>
			</g>
		</g>
	{/each}
</svg>
