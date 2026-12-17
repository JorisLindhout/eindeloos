<script lang="ts">
	import { COPY } from '../copy.ts';

	let {
		disabled = false,
		stuck = false,
		onclick
	}: {
		disabled?: boolean;
		stuck?: boolean;
		onclick: () => void;
	} = $props();
</script>

<button type="button" class={['again', stuck && 'stuck']} data-testid="again" {disabled} {onclick}>
	{COPY.ui.again}
</button>

<style>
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
	}

	.again:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 2px;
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

	@media (prefers-reduced-motion: reduce) {
		.again.stuck {
			animation: none;
		}
	}
</style>
