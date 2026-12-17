<script lang="ts">
	import { page } from '$app/state';
	import { COPY } from '#lib/copy.ts';

	const message = $derived(page.status === 404 ? COPY.error.notFound : COPY.error.generic);
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="error">
	<p class="code">{page.status}</p>
	<h1 class="message">{message}</h1>
	<a class="back" href="/">{COPY.error.back}</a>
</main>

<style>
	.error {
		position: fixed;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: var(--space-3);
		padding: 4vh 6vw;
		background: var(--bg);
		color: var(--ink);
		text-align: center;
	}

	.code {
		margin: 0;
		font-size: var(--text-label);
		font-weight: var(--weight-label);
		font-stretch: var(--stretch-label);
		letter-spacing: var(--track-label);
		opacity: var(--o-quiet);
	}

	.message {
		margin: 0;
		max-width: 40ch;
		font-size: var(--text-body);
		font-weight: var(--weight-body);
		font-stretch: var(--stretch-body);
		letter-spacing: var(--track-body);
		line-height: 1.35;
		text-wrap: balance;
	}

	.back {
		padding: var(--space-2) var(--space-3);
		border-radius: 999px;
		color: var(--ink);
		font-size: var(--text-control);
		font-weight: var(--weight-control);
		letter-spacing: var(--track-label);
		text-decoration: none;
		opacity: var(--o-quiet);
		transition: opacity var(--dur-quick) var(--ease);
	}

	.back:hover,
	.back:focus-visible {
		opacity: var(--o-hover);
		background: color-mix(in oklab, var(--ink) var(--wash), transparent);
	}
</style>
