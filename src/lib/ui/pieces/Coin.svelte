<script lang="ts">
	import type { Enamel } from '../palette.ts';

	let { enamel, r = 0.47 }: { enamel: Enamel; r?: number } = $props();
	const id = $props.id();
</script>

<defs>
	<radialGradient id="{id}-face" cx="0.36" cy="0.3" r="0.8">
		<stop offset="0" stop-color={enamel.light} />
		<stop offset="0.42" stop-color={enamel.face} />
		<stop offset="1" stop-color={enamel.deep} />
	</radialGradient>
</defs>
<circle {r} fill="url(#{id}-face)" />
<circle
	r={r * 0.72}
	fill="none"
	stroke={enamel.light}
	stroke-opacity="0.4"
	stroke-width={r * 0.06}
/>
<ellipse
	cx={-r * 0.3}
	cy={-r * 0.4}
	rx={r * 0.34}
	ry={r * 0.16}
	fill="#fff"
	opacity="0.5"
	transform="rotate(-28 {-r * 0.3} {-r * 0.4})"
/>
