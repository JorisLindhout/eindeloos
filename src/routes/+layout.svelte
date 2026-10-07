<script lang="ts">
	import '@fontsource-variable/bricolage-grotesque/wdth.css';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { PALETTES } from '#lib/ui/palette.ts';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Eindeloos</title>
	<meta name="description" content="A quiet place with small puzzles." />
	<meta name="theme-color" content={PALETTES.coins.bg} />
</svelte:head>

{@render children()}
