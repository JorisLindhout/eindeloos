<script lang="ts">
	import { fade } from 'svelte/transition';
	import { COPY } from '../../copy.ts';
	import { BOARDS } from '../../engines/jump.boards.ts';
	import { pegJumps, type JumpAction, type PegState } from '../../engines/jump.ts';
	import { Drag, nearest, type DragEnd, type Point } from '../drag.svelte.ts';
	import { FADE } from '../motion.ts';
	import { FLAG, PALETTES } from '../palette.ts';
	import Coin from '../pieces/Coin.svelte';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<PegState, JumpAction> = $props();
	const P = PALETTES.jump;
	const SLAB = 0.64;
	const DEPTH = 0.16;
	const drag = new Drag<number>();
	let selected: number | null = $state(null);
	let refused: number | null = $state(null);

	const layout = $derived(BOARDS[board.board]);
	const at = (hole: number): Point => [layout.holes[hole].x, layout.holes[hole].y];
	/** Neighbouring holes, bridged so the slab reads as one solid piece. */
	const bridges = $derived.by(() => {
		const pairs: Record<string, [number, number]> = {};
		for (const [from, over, to] of layout.lines) {
			for (const [a, b] of [
				[from, over],
				[over, to]
			]) {
				const pair: [number, number] = [Math.min(a, b), Math.max(a, b)];
				pairs[pair.join('-')] = pair;
			}
		}
		return Object.values(pairs);
	});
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
	/** The hole a dragged peg would land in if released now. */
	const armed = $derived(drag.moved && drag.item !== null ? landing(drag.item, drag.offset) : null);

	function refuse(peg: number) {
		refused = peg;
		setTimeout(() => {
			if (refused === peg) refused = null;
		}, 380);
	}

	function toggle(peg: number) {
		if (!locked) selected = selected === peg ? null : peg;
	}

	function landing(peg: number, offset: Point): number | null {
		const from = board.pegs.find((p) => p.id === peg);
		if (!from) return null;
		const [x, y] = at(from.hole);
		const hit = nearest(
			[x + offset[0], y + offset[1]],
			pegJumps(board, peg),
			(j) => at(j.to),
			0.55
		);
		return hit?.to ?? null;
	}

	function press(e: PointerEvent, peg: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, peg, (end) => release(peg, end));
	}

	function release(peg: number, end: DragEnd<number>) {
		if (!end.moved) return toggle(peg);
		selected = null;
		const to = landing(peg, end.offset);
		if (to === null || !act({ type: 'jump', peg, to })) refuse(peg);
	}

	function jumpTo(to: number) {
		if (selected === null) return;
		const peg = selected;
		selected = null;
		if (!act({ type: 'jump', peg, to })) refuse(peg);
	}
</script>

<svg {viewBox} class="board-svg" role="group" aria-label={COPY.a11y.pegs} data-testid="board-pegs">
	{#snippet slab(dx: number, dy: number, colour: string)}
		<g fill={colour} stroke={colour} stroke-width={SLAB * 2} stroke-linecap="round">
			{#each layout.holes as hole (hole.id)}
				<circle cx={hole.x + dx} cy={hole.y + dy} r={SLAB} stroke="none" />
			{/each}
			{#each bridges as [a, b] (`${a}-${b}`)}
				{@const [ax, ay] = at(a)}
				{@const [bx, by] = at(b)}
				<line x1={ax + dx} y1={ay + dy} x2={bx + dx} y2={by + dy} />
			{/each}
		</g>
	{/snippet}

	{@render slab(0.22, 0.34, P.shadow)}
	{@render slab(0, DEPTH, P.board.side)}
	{@render slab(0, 0, P.board.top)}

	{#each layout.holes as hole (hole.id)}
		<circle cx={hole.x} cy={hole.y} r="0.17" fill={P.board.hole} />
	{/each}

	{#if board.mark !== null}
		{@const [mx, my] = at(board.mark)}
		<circle
			class="mark"
			cx={mx}
			cy={my}
			r="0.36"
			fill="none"
			stroke={FLAG}
			role="img"
			aria-label={COPY.a11y.markedHole(board.mark + 1)}
		/>
	{/if}

	{#each jumps as jump (jump.to)}
		{@const [x, y] = at(jump.to)}
		<g
			class={['target', armed === jump.to && 'armed']}
			style:transform="translate({x}px, {y}px)"
			role="button"
			tabindex="0"
			aria-label={COPY.a11y.jumpTo(jump.to + 1, jump.to === board.mark)}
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
			aria-label={COPY.a11y.pegAt(peg.hole + 1)}
			aria-pressed={selected === peg.id}
			onpointerdown={(e) => press(e, peg.id)}
			onkeydown={(e) => onActivate(e, () => toggle(peg.id))}
			out:fade={FADE.out}
		>
			<ellipse class="shadow cast" cx="0.08" cy="0.14" rx="0.31" ry="0.3" />
			<g class="lift"><Coin tone={P.piece} r={0.31} /></g>
		</g>
	{/each}
</svg>
