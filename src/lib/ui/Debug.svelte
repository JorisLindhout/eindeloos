<script lang="ts">
	import { COPY } from '../copy.ts';
	import type { Game } from '../game/game.svelte.ts';

	let { game }: { game: Game } = $props();

	function onkeydown(e: KeyboardEvent) {
		if (e.target instanceof HTMLInputElement) return;
		if (e.key === 'n') game.skip();
	}
</script>

<svelte:window {onkeydown} />

<aside class="debug" aria-label={COPY.ui.debug}>
	<dl>
		<dt>n</dt>
		<dd>{game.n}</dd>
		<dt>engine</dt>
		<dd>{game.pin.engineId}</dd>
		<dt>kind</dt>
		<dd>{game.deal.meta.kind}</dd>
		<dt>band</dt>
		<dd>{game.pin.band}</dd>
		<dt>par</dt>
		<dd>{game.deal.meta.par ?? '–'}</dd>
		<dt>seed</dt>
		<dd>{game.pin.seed}</dd>
		<dt>mood</dt>
		<dd>{game.mood.toFixed(3)}</dd>
		<dt>stuck</dt>
		<dd>{game.unsolvable ? 'yes' : 'no'}</dd>
	</dl>
	<div class="actions">
		<button type="button" onclick={() => game.skip()}>skip (n)</button>
		<button type="button" onclick={() => game.forget()}>forget</button>
	</div>
</aside>

<style>
	.debug {
		position: fixed;
		right: 12px;
		bottom: 12px;
		z-index: 10;
		padding: 10px 12px;
		border-radius: 10px;
		background: rgb(20 30 30 / 0.82);
		color: #e8f1ee;
		font:
			12px/1.4 ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
	}

	dl {
		display: grid;
		grid-template-columns: auto auto;
		gap: 2px 12px;
		margin: 0 0 8px;
	}

	dt {
		opacity: 0.6;
	}

	dd {
		margin: 0;
		text-align: right;
	}

	.actions {
		display: flex;
		gap: 6px;
	}

	button {
		flex: 1;
		padding: 4px 6px;
		border: 1px solid rgb(255 255 255 / 0.25);
		border-radius: 6px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
</style>
