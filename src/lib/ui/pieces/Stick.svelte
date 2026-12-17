<script lang="ts">
	import type { Tone } from '../palette.ts';

	let { tone, angle = 0 }: { tone: Tone; angle?: number } = $props();
</script>

<g class="shadow">
	<g class="spin" style:transform="translate(0.025px, 0.045px) rotate({angle}deg)">
		<rect class="cast" x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" />
	</g>
</g>
<g class="lift">
	<g class="spin" style:transform="translate(0, 0.016px) rotate({angle}deg)">
		<rect x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" fill={tone.side} />
	</g>
	<g class="spin" style:transform="rotate({angle}deg)">
		<rect class="hit" x="-0.48" y="-0.18" width="0.96" height="0.36" />
		<rect x="-0.38" y="-0.025" width="0.76" height="0.05" rx="0.025" fill={tone.top} />
	</g>
</g>
