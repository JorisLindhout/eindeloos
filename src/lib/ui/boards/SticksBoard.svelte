<script lang="ts">
	import { fade } from 'svelte/transition';
	import { COPY } from '../../copy.ts';
	import {
		emptyEdges,
		parseEdge,
		type EdgeKey,
		type StickAction,
		type StickState
	} from '../../engines/sticks.ts';
	import { Drag, nearest, type DragEnd, type Point } from '../drag.svelte.ts';
	import { FADE } from '../motion.ts';
	import { PALETTES } from '../palette.ts';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<StickState, StickAction> = $props();

	const { piece: body, accent: node } = PALETTES.sticks;
	const uid = $props.id();

	/** Joints are small solid knobs where sticks meet: a lit top, a shaded underside, a cast shadow. */
	const JOINT = 0.06;
	const JOINT_DEPTH = 0.02;
	const JOINT_SHADOW: [number, number] = [0.02, 0.04];

	const drag = new Drag<number>();
	let selected: number | null = $state(null);
	let refused: number | null = $state(null);

	/** Paint order: the held piece last, so it lifts above its neighbours. */
	const ordered = $derived(
		[...board.sticks].sort(
			(a, b) => Number(a.id === (drag.item ?? selected)) - Number(b.id === (drag.item ?? selected))
		)
	);
	const viewBox = $derived(`-0.7 -0.7 ${board.width + 1.4} ${board.height + 1.4}`);
	const points = $derived(
		Array.from({ length: (board.width + 1) * (board.height + 1) }, (_, i): Point => [
			i % (board.width + 1),
			Math.floor(i / (board.width + 1))
		])
	);
	/** Joints a stick touches light up as nodes; the rest stay faint grid. */
	const joined = $derived(
		new Set(
			board.sticks.flatMap(({ edge }) => {
				const { dir, x, y } = parseEdge(edge);
				return [`${x},${y}`, dir === 'h' ? `${x + 1},${y}` : `${x},${y + 1}`];
			})
		)
	);
	const relocating = $derived(board.mode === 'relocate');
	const holding = $derived(drag.item ?? selected);
	const spent = $derived(board.movesUsed >= board.budget);
	const slots = $derived(
		relocating && holding !== null && !locked && !spent ? emptyEdges(board) : []
	);
	/** The slot a dragged stick would land in if released now. */
	const armed = $derived.by(() => {
		if (!drag.moved || drag.item === null) return null;
		const stick = board.sticks.find((s) => s.id === drag.item);
		return stick ? landing(stick.edge, drag.offset) : null;
	});

	function centre(edge: EdgeKey): Point {
		const { dir, x, y } = parseEdge(edge);
		return dir === 'h' ? [x + 0.5, y] : [x, y + 0.5];
	}

	function place(edge: EdgeKey, offset: Point = [0, 0]): string {
		const [x, y] = centre(edge);
		return `translate(${x + offset[0]}px, ${y + offset[1]}px)`;
	}

	/** Rotation lives inside the piece so shadows and side faces stay world-down. */
	const turn = (edge: EdgeKey) => (parseEdge(edge).dir === 'v' ? 90 : 0);

	function refuse(stick: number) {
		refused = stick;
		setTimeout(() => {
			if (refused === stick) refused = null;
		}, 380);
	}

	function tap(stick: number) {
		if (locked) return;
		if (!relocating) {
			if (!act({ type: 'remove', stick })) refuse(stick);
			return;
		}
		selected = selected === stick ? null : stick;
	}

	/** How far (user units) a dropped stick's centre may be from a slot's centre and still snap. */
	const REACH = 0.6;

	function landing(edge: EdgeKey, offset: Point): EdgeKey | null {
		const [x, y] = centre(edge);
		return nearest([x + offset[0], y + offset[1]], slots, centre, REACH);
	}

	function press(e: PointerEvent, stick: number, edge: EdgeKey) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, stick, (end) => release(stick, edge, end));
	}

	function release(stick: number, edge: EdgeKey, end: DragEnd<number>) {
		if (!end.moved) return tap(stick);
		selected = null;
		if (!relocating) {
			if (Math.hypot(...end.offset) > 0.7 && act({ type: 'remove', stick })) return;
			return refuse(stick);
		}
		const to = landing(edge, end.offset);
		if (!to || !act({ type: 'move', stick, to })) refuse(stick);
	}

	function moveTo(edge: EdgeKey) {
		if (selected === null) return;
		const stick = selected;
		selected = null;
		if (!act({ type: 'move', stick, to: edge })) refuse(stick);
	}
</script>

<svg
	{viewBox}
	class="board-svg"
	role="group"
	aria-label={COPY.a11y.sticks}
	data-testid="board-sticks"
>
	<defs>
		<linearGradient id="{uid}-joint" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0.5" stop-color={node.side} />
			<stop offset="1" stop-color={node.deep} />
		</linearGradient>
	</defs>

	{#each points as [x, y] (`${x},${y}`)}
		{#if joined.has(`${x},${y}`)}
			<circle class="cast" cx={x + JOINT_SHADOW[0]} cy={y + JOINT_SHADOW[1]} r={JOINT} />
			<circle cx={x} cy={y + JOINT_DEPTH} r={JOINT} fill="url(#{uid}-joint)" />
			<circle class="node" cx={x} cy={y} r={JOINT} fill={node.top} />
		{:else}
			<circle class="grid-point" cx={x} cy={y} r="0.035" />
		{/if}
	{/each}

	{#each slots as edge (edge)}
		{@const [x, y] = centre(edge)}
		{@const vertical = parseEdge(edge).dir === 'v'}
		<g
			class={['target', armed === edge && 'armed']}
			style:transform="translate({x}px, {y}px) rotate({vertical ? 90 : 0}deg)"
			role="button"
			tabindex="0"
			aria-label={COPY.a11y.layHere}
			onclick={() => moveTo(edge)}
			onkeydown={(e) => onActivate(e, () => moveTo(edge))}
		>
			<rect class="hit" x="-0.45" y="-0.2" width="0.9" height="0.4" />
			<line class="slot" x1="-0.36" x2="0.36" y1="0" y2="0" />
		</g>
	{/each}

	{#each ordered as stick (stick.id)}
		{@const t = turn(stick.edge)}
		<g
			class={[
				'piece',
				'stick',
				drag.item === stick.id && drag.moved && 'dragging',
				holding === stick.id && 'held',
				refused === stick.id && 'refuse'
			]}
			style:transform={place(stick.edge, drag.item === stick.id ? drag.offset : undefined)}
			role="button"
			tabindex="0"
			aria-label={relocating ? COPY.a11y.stick : COPY.a11y.stickRemove}
			aria-pressed={selected === stick.id}
			onpointerdown={(e) => press(e, stick.id, stick.edge)}
			onkeydown={(e) => onActivate(e, () => tap(stick.id))}
			out:fade={FADE.out}
		>
			<g class="shadow">
				<g class="spin" style:transform="translate(0.025px, 0.045px) rotate({t}deg)">
					<rect class="cast" x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" />
				</g>
			</g>
			<g class="lift">
				<g class="spin" style:transform="translate(0, 0.016px) rotate({t}deg)">
					<rect x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" fill={body.side} />
				</g>
				<g class="spin" style:transform="rotate({t}deg)">
					<rect class="hit" x="-0.48" y="-0.18" width="0.96" height="0.36" />
					<rect x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" fill={body.top} />
				</g>
			</g>
		</g>
	{/each}
</svg>
