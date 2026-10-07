<script lang="ts">
	import type { Tone } from '../palette.ts';

	let { tone, r = 0.47 }: { tone: Tone; r?: number } = $props();
	const id = $props.id();
	const depth = $derived(r * 0.2);
</script>

<defs>
	<linearGradient id="{id}-side" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0.5" stop-color={tone.side} />
		<stop offset="1" stop-color={tone.deep} />
	</linearGradient>
</defs>
<circle cy={depth} {r} fill="url(#{id}-side)" />
<circle {r} fill={tone.top} />
<circle r={r * 0.66} fill="none" stroke={tone.side} stroke-width={r * 0.07} opacity="0.5" />
