<script lang="ts">
	import { fade } from 'svelte/transition';
	import {
		emptyEdges,
		parseEdge,
		type EdgeKey,
		type StickAction,
		type StickState
	} from '../../engines/sticks.ts';
	import { Drag, nearest, type Point } from '../drag.svelte.ts';
	import { STICK_HEAD, WOOD } from '../palette.ts';
	import { onActivate, type BoardProps } from './types.ts';

	let { board, act, locked }: BoardProps<StickState, StickAction> = $props();
	const uid = $props.id();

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
	const relocating = $derived(board.mode === 'relocate');
	const holding = $derived(drag.item ?? selected);
	const spent = $derived(board.movesUsed >= board.budget);
	const slots = $derived(
		relocating && holding !== null && !locked && !spent ? emptyEdges(board) : []
	);

	function centre(edge: EdgeKey): Point {
		const { dir, x, y } = parseEdge(edge);
		return dir === 'h' ? [x + 0.5, y] : [x, y + 0.5];
	}

	function place(edge: EdgeKey, offset: Point = [0, 0], flip = false): string {
		const [x, y] = centre(edge);
		const turn = (parseEdge(edge).dir === 'v' ? 90 : 0) + (flip ? 180 : 0);
		return `translate(${x + offset[0]}px, ${y + offset[1]}px) rotate(${turn}deg)`;
	}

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

	function press(e: PointerEvent, stick: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement;
		if (!locked && svg) drag.begin(e, svg, stick);
	}

	function release(stick: number, edge: EdgeKey) {
		const end = drag.end();
		if (!end) return;
		if (!end.moved) return tap(stick);
		selected = null;
		if (!relocating) {
			if (Math.hypot(...end.offset) > 0.7 && act({ type: 'remove', stick })) return;
			return refuse(stick);
		}
		const [x, y] = centre(edge);
		const drop: Point = [x + end.offset[0], y + end.offset[1]];
		const to = nearest(drop, emptyEdges(board), centre, 0.42);
		if (!to || !act({ type: 'move', stick, to })) refuse(stick);
	}

	function moveTo(edge: EdgeKey) {
		if (selected === null) return;
		const stick = selected;
		selected = null;
		if (!act({ type: 'move', stick, to: edge })) refuse(stick);
	}
</script>

<svg {viewBox} class="board-svg" role="group" aria-label="Sticks" data-testid="board-sticks">
	<defs>
		<linearGradient id="{uid}-wood" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={WOOD.light} />
			<stop offset="0.55" stop-color={WOOD.mid} />
			<stop offset="1" stop-color={WOOD.deep} />
		</linearGradient>
		<radialGradient id="{uid}-head" cx="0.35" cy="0.3" r="0.8">
			<stop offset="0" stop-color="#f08a6c" />
			<stop offset="0.5" stop-color={STICK_HEAD} />
			<stop offset="1" stop-color="#8d2c18" />
		</radialGradient>
		<filter id="{uid}-blur" x="-50%" y="-50%" width="200%" height="200%">
			<feGaussianBlur stdDeviation="0.035" />
		</filter>
	</defs>

	{#each points as [x, y] (`${x},${y}`)}
		<circle class="grid-point" cx={x} cy={y} r="0.035" />
	{/each}

	{#each slots as edge (edge)}
		{@const [x, y] = centre(edge)}
		{@const vertical = parseEdge(edge).dir === 'v'}
		<g
			class="target"
			style:transform="translate({x}px, {y}px) rotate({vertical ? 90 : 0}deg)"
			role="button"
			tabindex="0"
			aria-label="Lay it here"
			onclick={() => moveTo(edge)}
			onkeydown={(e) => onActivate(e, () => moveTo(edge))}
		>
			<rect class="hit" x="-0.45" y="-0.2" width="0.9" height="0.4" />
			<line class="slot" x1="-0.36" x2="0.36" y1="0" y2="0" />
		</g>
	{/each}

	{#each ordered as stick (stick.id)}
		<g
			class={[
				'piece',
				'stick',
				drag.item === stick.id && drag.moved && 'dragging',
				holding === stick.id && 'held',
				refused === stick.id && 'refuse'
			]}
			style:transform={place(
				stick.edge,
				drag.item === stick.id ? drag.offset : undefined,
				stick.id % 2 === 1
			)}
			role="button"
			tabindex="0"
			aria-label={relocating ? 'Stick' : 'Stick, remove'}
			aria-pressed={selected === stick.id}
			onpointerdown={(e) => press(e, stick.id)}
			onpointermove={(e) => drag.move(e)}
			onpointerup={() => release(stick.id, stick.edge)}
			onpointercancel={() => drag.cancel()}
			onkeydown={(e) => onActivate(e, () => tap(stick.id))}
			out:fade={{ duration: 260 }}
		>
			<rect class="hit" x="-0.48" y="-0.18" width="0.96" height="0.36" />
			<rect
				class="shadow"
				x="-0.37"
				y="-0.06"
				width="0.74"
				height="0.12"
				rx="0.06"
				fill="#1d2b2a"
				opacity="0.2"
				filter="url(#{uid}-blur)"
			/>
			<g class="lift">
				<rect x="-0.37" y="-0.045" width="0.7" height="0.09" rx="0.045" fill="url(#{uid}-wood)" />
				<line
					x1="-0.3"
					x2="0.24"
					y1="-0.012"
					y2="-0.012"
					stroke={WOOD.grain}
					stroke-width="0.008"
					opacity="0.6"
				/>
				<ellipse cx="0.33" cy="0" rx="0.07" ry="0.06" fill="url(#{uid}-head)" />
			</g>
		</g>
	{/each}
</svg>
