<script lang="ts">
	import '@fontsource-variable/syne';
	import '../app.css';
	import { PALETTES } from '#lib/ui/palette.ts';

	let { children } = $props();
</script>

<svelte:head>
	<title>eindeloos</title>
	<meta name="theme-color" content={PALETTES.coins.bg} />
</svelte:head>

{@render children()}
