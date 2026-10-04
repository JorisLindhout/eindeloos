<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { browser, dev } from '$app/env';
	import { page } from '$app/state';
	import { settleMs, stageVars } from '#lib/core/atmosphere.ts';
	import { Game } from '#lib/game/game.svelte.ts';
	import Cell from '#lib/ui/Cell.svelte';
	import Debug from '#lib/ui/Debug.svelte';

	const game = new Game(browser ? localStorage : undefined);
	onMount(() => game.load());

	const atmosphere = $derived(
		Object.entries(stageVars(game.n))
			.map(([k, v]) => `${k}: ${v}`)
			.join('; ')
	);
	const rule = $derived(!game.ready ? '' : game.unsolvable ? 'Again.' : game.rules);
	const budget = $derived.by(() => {
		const s = game.state as { budget?: unknown; movesUsed?: number } | null;
		if (!game.ready || !s || typeof s.budget !== 'number') return null;
		return { total: s.budget, left: Math.max(0, s.budget - (s.movesUsed ?? 0)) };
	});
	const debug = $derived(dev && browser && page.url.searchParams.has('debug'));
</script>

<main
	class="stage"
	style={atmosphere}
	style:--settle="{settleMs(game.n)}ms"
	data-ready={game.ready}
	data-settling={game.settling}
>
	<div class="sky" aria-hidden="true"></div>
	<div class="floor" aria-hidden="true"></div>

	<h1 class="brand">Eindeloos</h1>

	<div class="play">
		{#if game.ready}
			{#key game.dealKey}
				<div
					class={['board', game.settling && 'settling', game.unsolvable && 'stuck']}
					data-testid="board"
					data-engine={game.pin.engineId}
					in:fade={{ duration: 520, delay: 160 }}
					out:fade={{ duration: 240 }}
				>
					<Cell {game} />
				</div>
			{/key}
		{/if}
	</div>

	<div class="foot">
		{#key rule}
			<p class="rule" data-testid="rule" in:fade={{ duration: 400 }}>{rule}</p>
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
			Again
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

	.stage {
		--sky-top: color-mix(in oklab, #fdf6e8, #eef1f2 var(--cool));
		--sky: color-mix(in oklab, #f3e4c8, #dde3e6 var(--cool));
		--ground: color-mix(in oklab, #bcdccf, #c4cdd1 var(--cool));
	}

	.sky {
		position: absolute;
		inset: 0;
		z-index: -2;
		background:
			radial-gradient(120% 70% at 50% 6%, rgb(255 252 244 / var(--glow)) 0%, transparent 60%),
			linear-gradient(180deg, var(--sky-top) 0%, var(--sky) 58%, var(--ground) 100%);
	}

	.sky::after {
		content: '';
		position: absolute;
		inset: 0;
		opacity: var(--grain);
		mix-blend-mode: multiply;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.2 0 0 0 0 0.18 0 0 0 0 0.15 0 0 0 0.9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
	}

	.floor {
		position: absolute;
		left: 50%;
		bottom: -18vh;
		z-index: -1;
		width: 150vmax;
		height: 62vh;
		translate: -50% 0;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--ground), white 18%) 0%,
			color-mix(in oklab, var(--ground), transparent 10%) 55%,
			transparent 100%
		);
	}

	.brand {
		margin: 0;
		font-size: clamp(1rem, 2.1vw, 1.3rem);
		font-weight: 620;
		font-stretch: 82%;
		letter-spacing: 0.04em;
		color: var(--ink-soft);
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
		filter: drop-shadow(0 18px 22px rgb(40 50 45 / 0.08));
		transition: filter 600ms ease;
	}

	.board.stuck {
		filter: saturate(0.72) drop-shadow(0 18px 22px rgb(40 50 45 / 0.05));
	}

	.board.settling {
		animation: settle var(--settle) cubic-bezier(0.3, 0.7, 0.2, 1) forwards;
	}

	@keyframes settle {
		0% {
			scale: 1;
			filter: brightness(1) drop-shadow(0 18px 22px rgb(40 50 45 / 0.08));
		}
		35% {
			scale: 1.025;
			filter: brightness(1.07) drop-shadow(0 26px 30px rgb(40 50 45 / 0.06));
		}
		100% {
			scale: 0.985;
			filter: brightness(1.03) drop-shadow(0 12px 16px rgb(40 50 45 / 0.06));
		}
	}

	.foot {
		display: grid;
		justify-items: center;
		gap: 0.55rem;
		min-height: 7.5rem;
	}

	.rule {
		margin: 0;
		max-width: 40ch;
		min-height: 1.4em;
		text-wrap: balance;
		text-align: center;
		font-size: clamp(1.05rem, 2.6vw, 1.4rem);
		font-weight: 460;
		font-stretch: 92%;
		letter-spacing: 0.005em;
		line-height: 1.35;
	}

	.budget {
		display: flex;
		gap: 7px;
		height: 8px;
	}

	.pip {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		border: 1.5px solid var(--ink-soft);
		opacity: 0.55;
		transition:
			background 200ms ease,
			opacity 200ms ease;
	}

	.pip.left {
		background: var(--ink-soft);
	}

	.again {
		margin-top: 0.3rem;
		padding: 0.45rem 1rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: 0.95rem;
		font-weight: 520;
		letter-spacing: 0.06em;
		opacity: 0.5;
		cursor: pointer;
		transition:
			opacity 200ms ease,
			background 200ms ease;
	}

	.again:hover,
	.again:focus-visible {
		opacity: 0.85;
		background: rgb(255 255 255 / 0.35);
		outline: none;
	}

	.again:disabled {
		cursor: default;
		opacity: 0.25;
	}

	.again.stuck {
		opacity: 0.95;
		background: rgb(255 255 255 / 0.45);
		animation: breathe 2.4s ease-in-out 2;
	}

	@keyframes breathe {
		50% {
			background: rgb(255 255 255 / 0.7);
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
