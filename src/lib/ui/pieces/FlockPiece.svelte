<script lang="ts">
	import type { Tone } from '../palette.ts';

	let { tone, facing, eye }: { tone: Tone; facing: 1 | -1; eye: string } = $props();
	const id = $props.id();
</script>

<defs>
	<linearGradient id="{id}-body" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0.5" stop-color={tone.top} />
		<stop offset="1" stop-color={tone.side} />
	</linearGradient>
</defs>
<ellipse class="shadow cast" cx="0.12" cy="0.24" rx="0.42" ry="0.12" />
<g class="lift">
	<g transform="rotate({facing * 9})">
		<path
			d="M {-0.4 * facing} 0.08 C {-0.42 * facing} -0.3, {0.2 * facing} -0.4, {0.38 *
				facing} -0.08 L {0.5 * facing} -0.02 L {0.38 * facing} 0.06 C {0.3 * facing} 0.24, {-0.3 *
				facing} 0.28, {-0.4 * facing} 0.08 Z"
			fill="url(#{id}-body)"
		/>
		<circle cx={0.2 * facing} cy="-0.1" r="0.045" fill={eye} />
	</g>
</g>
