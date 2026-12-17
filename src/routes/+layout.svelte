<script lang="ts">
	import '@fontsource-variable/syne';
	import '../app.css';
	import { PALETTES } from '#lib/ui/palette.ts';

	let { children } = $props();
</script>

<svelte:head>
	<title>Eindeloos</title>
	<meta name="description" content="A quiet place with small puzzles." />
	<meta name="theme-color" content={PALETTES.coins.bg} />
</svelte:head>

{@render children()}
