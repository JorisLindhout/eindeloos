import { ATMOSPHERE_TAU, MAX_DIM } from '../core/atmosphere.ts';
import { STORAGE_KEY } from '../core/persistence.ts';
import type { EngineId } from '../core/types.ts';

/** One material in three values: lit face, side face, and the shaded end of the side. */
export interface Tone {
	top: string;
	side: string;
	deep: string;
}

/**
 * Each engine lives in one near-monochrome world with a single pop of colour.
 * Fills are flat; gradients only shade side faces. Shadows are hard and flat.
 */
export interface Palette {
	/** Stage field. */
	bg: string;
	/** Flat floor under the board. */
	ground: string;
	/** Cast shadows and wells. */
	shadow: string;
	/** Text, pips and the Again control. */
	ink: string;
	/** Targets, grid points, slots. */
	marker: string;
	/** The main pieces, in the world's own hue. */
	piece: Tone;
	/** The pop: the one thing that is not the world's hue. */
	accent: Tone;
	/** Slabs and holes the pieces sit on, where an engine has them. */
	board: Tone & { hole: string };
}

export const PALETTES: Record<EngineId, Palette> = {
	/** Night tower: navy field, cyan coins, a flame-orange flock. */
	coins: {
		bg: '#142250',
		ground: '#101c44',
		shadow: '#0a1433',
		ink: '#c9e3f0',
		marker: '#7cc6e4',
		piece: { top: '#4fb3d9', side: '#2f86b0', deep: '#1d5f86' },
		accent: { top: '#ff7a2e', side: '#d4561c', deep: '#a63c10' },
		board: { top: '#1c2d63', side: '#152455', deep: '#101c44', hole: '#0c1738' }
	},
	/** Grove: green on green, tangerine joints. */
	sticks: {
		bg: '#1f4a2c',
		ground: '#1a4026',
		shadow: '#13321d',
		ink: '#d3ebcf',
		marker: '#8fd39a',
		piece: { top: '#4caa5c', side: '#33854a', deep: '#24663a' },
		accent: { top: '#ff9a3c', side: '#d97a22', deep: '#a85a14' },
		board: { top: '#25553a', side: '#1c4a2c', deep: '#173f25', hole: '#13321d' }
	},
	/** Sand: castles in late light, a sky-blue flock and a yellow flag. */
	jump: {
		bg: '#b47c4c',
		ground: '#a66f41',
		shadow: '#6e4325',
		ink: '#3d2414',
		marker: '#4a2c18',
		piece: { top: '#f1d4a8', side: '#c99a62', deep: '#9a6a3c' },
		accent: { top: '#6cc0ee', side: '#3f93c4', deep: '#2b6f9a' },
		board: { top: '#d6a36e', side: '#a8733f', deep: '#7d5028', hole: '#6b4424' }
	}
};

/** Jump's second pop: the mark a last peg must end on. */
export const FLAG = '#f2cc3a';

/** CSS custom properties that let the stage and shared piece styles follow the engine. */
export function paletteVars(p: Palette): Record<string, string> {
	return {
		'--bg': p.bg,
		'--ground': p.ground,
		'--shadow': p.shadow,
		'--ink': p.ink,
		'--marker': p.marker
	};
}

/**
 * Tiny inline script for `<svelte:head>` that applies the saved world's CSS custom properties
 * to `:root` before first paint, preventing a flash of the default (`coins`) palette on reload.
 */
export function bootWorldScript(): string {
	const map = Object.fromEntries(Object.entries(PALETTES).map(([id, p]) => [id, paletteVars(p)]));
	return `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||'null');if(!s)return;var p=${JSON.stringify(map)}[s.engineId];if(!p)return;var r=document.documentElement.style;for(var k in p)r.setProperty(k,p[k]);if(typeof s.streamIndex==='number'&&s.streamIndex>=0){var d=((1-Math.exp(-s.streamIndex/${ATMOSPHERE_TAU}))*${MAX_DIM}).toFixed(1)+'%';r.setProperty('--dim',d);}var m=document.querySelector('meta[name="theme-color"]');if(m&&p['--bg'])m.setAttribute('content',p['--bg']);}catch(e){}})();`;
}
