<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { browser, dev } from '$app/env';
	import { page } from '$app/state';
	import { COPY } from '#lib/copy.ts';
	import { settleMs, stageVars } from '#lib/core/atmosphere.ts';
	import { pinFor } from '#lib/core/stream.ts';
	import type { Band, EngineId } from '#lib/core/types.ts';
	import { ENGINES } from '#lib/engines/index.ts';
	import { Game } from '#lib/game/game.svelte.ts';
	import AgainButton from '#lib/ui/AgainButton.svelte';
	import BudgetPips from '#lib/ui/BudgetPips.svelte';
	import Cell from '#lib/ui/Cell.svelte';
	import Debug from '#lib/ui/Debug.svelte';
	import { FADE } from '#lib/ui/motion.ts';
	import { bootWorldScript, PALETTES, paletteVars } from '#lib/ui/palette.ts';

	const bootScript = ['<script>', bootWorldScript(), '</', 'script>'].join('');

	const game = new Game(browser ? localStorage : undefined);
	onMount(() => {
		if (dev && browser) {
			const params = page.url.searchParams;
			const seedParam = params.get('seed');
			const nParam = params.get('n');
			if (seedParam !== null && /^\d+$/.test(seedParam)) {
				const rawEngine = params.get('engine');
				const engineId: EngineId =
					rawEngine && rawEngine in ENGINES ? (rawEngine as EngineId) : 'coins';
				const rawBand = Number(params.get('band') ?? 0);
				const band: Band = rawBand === 1 || rawBand === 2 ? rawBand : 0;
				game.loadPin({ engineId, seed: Number(seedParam), band });
				return;
			}
			if (nParam !== null && /^\d+$/.test(nParam)) {
				const n = Number(nParam);
				game.loadPin(pinFor(n), n);
				return;
			}
		}
		game.load();
	});

	$effect(() => {
		if (!game.ready) return;
		const meta = document.querySelector('meta[name="theme-color"]');
		meta?.setAttribute('content', PALETTES[game.pin.engineId].bg);
	});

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

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html bootScript}
</svelte:head>

<main
	class="stage"
	style={game.ready ? world : undefined}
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
		<p class="sr-only" aria-live="polite">
			{#if game.refusedCount > 0}
				{#key game.refusedCount}
					<span>{COPY.a11y.moveRefused}</span>
				{/key}
			{/if}
		</p>

		{#if budget}
			<BudgetPips total={budget.total} left={budget.left} />
		{:else}
			<div class="budget-slot" aria-hidden="true"></div>
		{/if}

		<AgainButton
			stuck={game.unsolvable}
			disabled={!game.ready || game.settling}
			onclick={() => game.again()}
		/>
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
		grid-template-columns: minmax(0, 1fr);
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
	}

	.stage[data-ready='true'] {
		transition: color var(--dur-world) var(--ease);
	}

	.sky,
	.floor {
		position: absolute;
	}

	.stage[data-ready='true'] .sky,
	.stage[data-ready='true'] .floor {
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
		margin-inline-end: calc(var(--track-brand) * -1);
		font-size: var(--text-label);
		font-weight: var(--weight-label);
		font-stretch: var(--stretch-label);
		letter-spacing: var(--track-brand);
		white-space: nowrap;
		color: var(--ink);
		opacity: var(--o-quiet);
	}

	.play {
		display: grid;
		place-items: center;
		width: 100%;
		min-width: 0;
		min-height: 0;
	}

	.board {
		grid-area: 1 / 1;
		width: min(88vw, 100%, 620px);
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
		width: 100%;
		min-width: 0;
		gap: var(--space-2);
		min-height: 7.5rem;
		padding-top: var(--space-3);
	}

	.rule {
		margin: 0;
		max-width: min(40ch, 100%);
		min-height: 1.4em;
		text-wrap: balance;
		text-align: center;
		font-size: var(--text-body);
		font-weight: var(--weight-body);
		font-stretch: var(--stretch-body);
		letter-spacing: var(--track-body);
		line-height: 1.35;
	}

	.budget-slot {
		height: calc(var(--pip) + 1px);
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
		.stage[data-ready='true'],
		.stage[data-ready='true'] .sky,
		.stage[data-ready='true'] .floor,
		.board {
			transition: none;
		}

		.board.settling {
			animation: none;
		}
	}
</style>
