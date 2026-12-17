<script lang="ts">
	import { COPY } from '../copy.ts';

	let { total, left }: { total: number; left: number } = $props();
</script>

<div class="budget" role="status" aria-label={COPY.a11y.movesLeft(left, total)}>
	{#each { length: total }, i (i)}
		<span class={['pip', i < left && 'left']} aria-hidden="true"></span>
	{/each}
</div>

<style>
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
</style>
