import type { FadeParams } from 'svelte/transition';

/** Svelte fade timings, in ms. CSS transition tokens live in app.css. */
export const FADE = {
	/** A new board arriving after the old one has gone. */
	in: { duration: 520, delay: 160 },
	/** Boards and pieces leaving. */
	out: { duration: 240 },
	/** The rule line changing. */
	text: { duration: 400 }
} satisfies Record<string, FadeParams>;
