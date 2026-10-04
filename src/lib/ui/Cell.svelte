<script lang="ts">
	import { untrack } from 'svelte';
	import type { CoinState } from '../engines/coins.ts';
	import type { JumpState } from '../engines/jump.ts';
	import type { StickState } from '../engines/sticks.ts';
	import type { Game } from '../game/game.svelte.ts';
	import HopBoard from './boards/HopBoard.svelte';
	import LatticeBoard from './boards/LatticeBoard.svelte';
	import PegBoard from './boards/PegBoard.svelte';
	import StickBoard from './boards/SticksBoard.svelte';
	import StripBoard from './boards/StripBoard.svelte';

	let { game }: { game: Game } = $props();

	// While fading out, keep showing this cell's own last state, not the next deal.
	const dealKey = untrack(() => game.dealKey);
	let last = untrack(() => game.state) as CoinState | StickState | JumpState;
	const board = $derived.by(() => {
		if (game.dealKey === dealKey) last = game.state as typeof last;
		return last;
	});
	const locked = $derived(game.settling || game.dealKey !== dealKey);
	const act = (action: unknown) => game.act(action);
</script>

{#if board.mode === 'lattice-touch2'}
	<LatticeBoard {board} {act} {locked} />
{:else if board.mode === 'strip-slide'}
	<StripBoard {board} {act} {locked} />
{:else if board.mode === 'peg-remove'}
	<PegBoard {board} {act} {locked} />
{:else if board.mode === 'line-hop'}
	<HopBoard {board} {act} {locked} />
{:else}
	<StickBoard {board} {act} {locked} />
{/if}
