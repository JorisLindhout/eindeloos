<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { browser, dev } from '$app/env';
	import { page } from '$app/state';
	import { COPY } from '#lib/copy.ts';
	import { settleMs, stageVars } from '#lib/core/atmosphere.ts';
	import { Game } from '#lib/game/game.svelte.ts';
	import Cell from '#lib/ui/Cell.svelte';
	import Debug from '#lib/ui/Debug.svelte';
	import { FADE } from '#lib/ui/motion.ts';
	import { PALETTES, paletteVars } from '#lib/ui/palette.ts';

	const game = new Game(browser ? localStorage : undefined);
	onMount(() => game.load());

	const world = $derived(
		Object.entries({ ...paletteVars(PALETTES[game.pin.engineId]), ...stageVars(game.n) })
			.map(([k, v]) => `${k}: ${v}`)
			.join('; ')
	);
	const rule = $derived(!game.ready ? '' : (game.deadEnd ?? game.rules));
	const budget = $derived.by(() => {
		const s = game.state as { budget?: unknown; movesUsed?: number } | null;
		if (!game.ready || !s || typeof s.budget !== 'number') return null;
		return { total: s.budget, left: Math.max(0, s.budget - (s.movesUsed ?? 0)) };
	});
	const debug = $derived(dev && browser && page.url.searchParams.has('debug'));
</script>

<main
	class="stage"
	style={world}
	style:--settle="{settleMs(game.n)}ms"
	data-ready={game.ready}
	data-settling={game.settling}
>
	<div class="sky" aria-hidden="true"></div>
	<div class="floor" aria-hidden="true"></div>

	<h1 class="brand">{COPY.ui.brand}</h1>

	<div class="play">
		{#if game.ready}
			{#key game.dealKey}
				<div
					class={['board', game.settling && 'settling', game.unsolvable && 'stuck']}
					data-testid="board"
					data-engine={game.pin.engineId}
					in:fade={FADE.in}
					out:fade={FADE.out}
				>
					<Cell {game} />
				</div>
			{/key}
		{/if}
	</div>

	<div class="foot">
		{#key rule}
			<p class="rule" data-testid="rule" in:fade={FADE.text}>{rule}</p>
		{/key}
		<p class="sr-only" aria-live="polite">{rule}</p>

		<div class="budget" aria-hidden="true">
			{#if budget}
				{#each { length: budget.total }, i (i)}
					<span class={['pip', i < budget.left && 'left']}></span>
				{/each}
			{/if}
		</div>

		<button
			type="button"
			class={['again', game.unsolvable && 'stuck']}
			data-testid="again"
			disabled={!game.ready || game.settling}
			onclick={() => game.again()}
		>
			{COPY.ui.again}
		</button>
	</div>

	{#if debug}
		<Debug {game} />
	{/if}
</main>

<style>
	.stage {
		position: fixed;
		inset: 0;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		justify-items: center;
		padding: max(env(safe-area-inset-top), 2.2vh) 4vw max(env(safe-area-inset-bottom), 3.2vh);
		isolation: isolate;
	}

	/* Each world sinks toward dusk as the stream goes on. */
	.stage {
		--field: color-mix(in oklab, var(--bg), var(--dusk) var(--dim));
		--floor: color-mix(in oklab, var(--ground), var(--dusk) var(--dim));
		--shade: color-mix(in oklab, var(--shadow), var(--dusk) var(--dim));
		--floor-rim: color-mix(in oklab, var(--field) 40%, var(--floor));
		--floor-deep: color-mix(in oklab, var(--floor) 45%, var(--shade));
		color: var(--ink);
		transition: color var(--dur-world) var(--ease);
	}

	.sky,
	.floor {
		position: absolute;
		transition: background-color var(--dur-world) var(--ease);
	}

	.sky {
		inset: 0;
		z-index: -2;
		background-color: var(--field);
	}

	.floor {
		--floor-h: clamp(11.5rem, 23vh, 14.5rem);
		left: 50%;
		bottom: calc(var(--floor-h) * -1);
		z-index: -1;
		width: 170vmax;
		height: calc(var(--floor-h) * 2);
		translate: -50% 0;
		border-radius: 50%;
		background: linear-gradient(180deg, var(--floor) 0%, var(--floor-deep) 52%);
		box-shadow: inset 0 7px 0 var(--floor-rim);
	}

	.brand {
		margin: 0;
		font-size: var(--text-label);
		font-weight: var(--weight-label);
		font-stretch: var(--stretch-label);
		letter-spacing: var(--track-label);
		color: var(--ink);
		opacity: var(--o-quiet);
	}

	.play {
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 0;
	}

	.board {
		grid-area: 1 / 1;
		width: min(88vw, 620px);
		height: min(56vh, 520px);
		transition: filter var(--dur-mood) var(--ease);
	}

	.board.stuck {
		filter: saturate(0.6) brightness(0.9);
	}

	.board.settling {
		animation: settle var(--settle) var(--ease-settle) forwards;
	}

	@keyframes settle {
		0% {
			scale: 1;
			filter: brightness(1);
		}
		35% {
			scale: 1.025;
			filter: brightness(1.12);
		}
		100% {
			scale: 0.985;
			filter: brightness(1.05);
		}
	}

	.foot {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: var(--space-2);
		min-height: 7.5rem;
		padding-top: var(--space-3);
	}

	.rule {
		margin: 0;
		max-width: 40ch;
		min-height: 1.4em;
		text-wrap: balance;
		text-align: center;
		font-size: var(--text-body);
		font-weight: var(--weight-body);
		font-stretch: var(--stretch-body);
		letter-spacing: var(--track-body);
		line-height: 1.35;
	}

	.budget {
		display: flex;
		gap: var(--pip);
		height: calc(var(--pip) + 1px);
	}

	.pip {
		width: var(--pip);
		height: var(--pip);
		border-radius: 50%;
		border: 1.5px solid var(--ink);
		opacity: var(--o-quiet);
		transition:
			background var(--dur-quick) var(--ease),
			opacity var(--dur-quick) var(--ease);
	}

	.pip.left {
		background: var(--ink);
	}

	.again {
		margin-top: var(--space-1);
		padding: var(--space-2) var(--space-3);
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: var(--text-control);
		font-weight: var(--weight-control);
		letter-spacing: var(--track-label);
		opacity: var(--o-quiet);
		cursor: pointer;
		transition:
			opacity var(--dur-quick) var(--ease),
			background var(--dur-quick) var(--ease);
	}

	.again:hover,
	.again:focus-visible {
		opacity: var(--o-hover);
		background: color-mix(in oklab, var(--ink) var(--wash), transparent);
		outline: none;
	}

	.again:disabled {
		cursor: default;
		opacity: var(--o-ghost);
	}

	.again.stuck {
		opacity: var(--o-lit);
		background: color-mix(in oklab, var(--ink) var(--wash), transparent);
		animation: breathe 2.4s ease-in-out 2;
	}

	@keyframes breathe {
		50% {
			background: color-mix(in oklab, var(--ink) var(--wash-strong), transparent);
		}
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		.board.settling,
		.again.stuck {
			animation: none;
		}
	}
</style>
