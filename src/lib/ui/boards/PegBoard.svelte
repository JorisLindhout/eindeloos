<script lang="ts">
	import { fade } from 'svelte/transition';
	import { BOARDS } from '../../engines/jump.boards.ts';
	import { pegJumps, type JumpAction, type PegState } from '../../engines/jump.ts';
	import { Drag, nearest, type Point } from '../drag.svelte.ts';
	import { ENAMEL, WOOD } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<PegState, JumpAction> = $props();
	const uid = $props.id();

	const drag = new Drag<number>();
	let selected: number | null = $state(null);
	let refused: number | null = $state(null);

	const layout = $derived(BOARDS[board.board]);
	const at = (hole: number): Point => [layout.holes[hole].x, layout.holes[hole].y];
	/** Paint order: the held piece last, so it lifts above its neighbours. */
	const ordered = $derived(
		[...board.pegs].sort(
			(a, b) => Number(a.id === (drag.item ?? selected)) - Number(b.id === (drag.item ?? selected))
		)
	);
	const viewBox = $derived.by(() => {
		const xs = layout.holes.map((h) => h.x);
		const ys = layout.holes.map((h) => h.y);
		const pad = 1;
		const minX = Math.min(...xs) - pad;
		const minY = Math.min(...ys) - pad;
		return `${minX} ${minY} ${Math.max(...xs) + pad - minX} ${Math.max(...ys) + pad - minY}`;
	});
	const holding = $derived(drag.item ?? selected);
	const jumps = $derived(holding === null || locked ? [] : pegJumps(board, holding));

	function refuse(peg: number) {
		refused = peg;
		setTimeout(() => {
			if (refused === peg) refused = null;
		}, 380);
	}

	function toggle(peg: number) {
		if (!locked) selected = selected === peg ? null : peg;
	}

	function press(e: PointerEvent, peg: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, peg);
	}

	function release(peg: number, hole: number) {
		const end = drag.end();
		if (!end) return;
		if (!end.moved) return toggle(peg);
		selected = null;
		const [x, y] = at(hole);
		const drop: Point = [x + end.offset[0], y + end.offset[1]];
		const hit = nearest(drop, pegJumps(board, peg), (j) => at(j.to), 0.55);
		if (!hit || !act({ type: 'jump', peg, to: hit.to })) refuse(peg);
	}

	function jumpTo(to: number) {
		if (selected === null) return;
		const peg = selected;
		selected = null;
		if (!act({ type: 'jump', peg, to })) refuse(peg);
	}
</script>

<svg {viewBox} class="board-svg" role="group" aria-label="Pegs" data-testid="board-pegs">
	<defs>
		<radialGradient id="{uid}-shadow">
			<stop offset="0.55" stop-color="#1d2b2a" stop-opacity="0.28" />
			<stop offset="1" stop-color="#1d2b2a" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="{uid}-hole" cx="0.5" cy="0.38" r="0.6">
			<stop offset="0" stop-color="#3a2a17" stop-opacity="0.75" />
			<stop offset="1" stop-color="#3a2a17" stop-opacity="0.25" />
		</radialGradient>
		<linearGradient id="{uid}-wood" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={WOOD.light} />
			<stop offset="1" stop-color={WOOD.mid} />
		</linearGradient>
		<filter id="{uid}-blur" x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation="0.12" />
		</filter>
	</defs>

	<g class="slab-shadow" filter="url(#{uid}-blur)" opacity="0.28">
		{#each layout.holes as hole (hole.id)}
			<circle cx={hole.x + 0.06} cy={hole.y + 0.16} r="0.64" fill="#1d2b2a" />
		{/each}
	</g>
	<g class="slab">
		{#each layout.holes as hole (hole.id)}
			<circle cx={hole.x} cy={hole.y} r="0.64" fill="url(#{uid}-wood)" />
		{/each}
	</g>

	{#each layout.holes as hole (hole.id)}
		<circle cx={hole.x} cy={hole.y} r="0.17" fill="url(#{uid}-hole)" />
	{/each}

	{#if board.mark !== null}
		{@const [mx, my] = at(board.mark)}
		<circle class="mark" cx={mx} cy={my} r="0.33" fill="none" stroke={ENAMEL[1].deep} />
	{/if}

	{#each jumps as jump (jump.to)}
		{@const [x, y] = at(jump.to)}
		<g
			class="target"
			style:transform="translate({x}px, {y}px)"
			role="button"
			tabindex="0"
			aria-label="Jump here"
			onclick={() => jumpTo(jump.to)}
			onkeydown={(e) => onActivate(e, () => jumpTo(jump.to))}
		>
			<circle class="hit" r="0.44" />
			<circle class="dot" r="0.12" />
		</g>
	{/each}

	{#each ordered as peg (peg.id)}
		{@const [x, y] = at(peg.hole)}
		{@const [dx, dy] = drag.item === peg.id ? drag.offset : [0, 0]}
		<g
			class={[
				'piece',
				drag.item === peg.id && drag.moved && 'dragging',
				holding === peg.id && 'held',
				refused === peg.id && 'refuse'
			]}
			style:transform="translate({x + dx}px, {y + dy}px)"
			role="button"
			tabindex="0"
			aria-label="Peg"
			aria-pressed={selected === peg.id}
			onpointerdown={(e) => press(e, peg.id)}
			onpointermove={(e) => drag.move(e)}
			onpointerup={() => release(peg.id, peg.hole)}
			onpointercancel={() => drag.cancel()}
			onkeydown={(e) => onActivate(e, () => toggle(peg.id))}
			out:fade={{ duration: 240 }}
		>
			<ellipse class="shadow" cx="0.03" cy="0.1" rx="0.38" ry="0.35" fill="url(#{uid}-shadow)" />
			<g class="lift"><Coin enamel={ENAMEL[3]} r={0.31} /></g>
		</g>
	{/each}
</svg>
