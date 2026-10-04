<script lang="ts">
	import '@fontsource-variable/bricolage-grotesque/wdth.css';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Eindeloos</title>
	<meta name="description" content="A quiet place with small puzzles." />
	<meta name="theme-color" content="#f3e6cf" />
</svelte:head>

{@render children()}
