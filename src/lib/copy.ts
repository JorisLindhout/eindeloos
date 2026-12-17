const WORDS = [
	'Zero',
	'One',
	'Two',
	'Three',
	'Four',
	'Five',
	'Six',
	'Seven',
	'Eight',
	'Nine',
	'Ten'
];

/** "Three" */
export const word = (n: number): string => WORDS[n] ?? String(n);

/** "three" */
export const lowerWord = (n: number): string => word(n).toLowerCase();

export const sentence = (...parts: (string | false | null | undefined)[]): string =>
	parts.filter(Boolean).join(' ');

/** All user-facing copy: UI chrome, puzzle rules, dead-end notices, and accessibility labels. */
export const COPY = {
	ui: {
		brand: 'eindeloos',
		again: 'again',
		debug: 'Debug'
	},
	error: {
		notFound: 'Nothing here.',
		generic: 'Something went wrong.',
		back: 'Back to the puzzle'
	},
	coins: {
		law: 'Touch two.',
		moves: (n: number) => `${word(n)} moves.`,
		goals: {
			line: 'Make a line.',
			touchAll: 'Each touches two.',
			invert: 'Turn it over.',
			shapes: {
				diamond: 'Make a diamond.',
				triangle: 'Make a triangle.',
				ring: 'Make a ring.',
				hexagon: 'Make a hexagon.'
			}
		},
		strip: {
			rules: 'Slide or hop. Swap sides.',
			rulesTerse: 'Swap sides.'
		},
		deadEnd: {
			movesSpent: 'Moves spent.',
			noMoves: 'No moves left.'
		}
	},
	sticks: {
		law: (mode: 'remove' | 'relocate', budget: number) =>
			`${mode === 'remove' ? 'Remove' : 'Move'} ${lowerWord(budget)}.`,
		noStrays: 'No strays.',
		goals: {
			flipH: 'Face the other way.',
			flipV: 'Upside down.',
			squares: (count: number) => `${word(count)} small square${count === 1 ? '' : 's'}.`
		},
		deadEnd: {
			movesSpent: 'Moves spent.',
			notIn: (left: number) => `Not in ${lowerWord(left)}.`
		}
	},
	jump: {
		peg: {
			law: 'Jump and remove.',
			goal: 'One left.',
			goalMarked: 'One left, on the mark.',
			deadEndNoJumps: 'No jumps left.',
			deadEndBlocked: 'Not from here.'
		},
		hop: {
			rules: 'Forward only. Slide or hop. Swap sides.',
			rulesTerse: 'Forward only. Swap sides.',
			deadEndNoMoves: 'No moves left.',
			deadEndBlocked: 'Not from here.'
		}
	},
	a11y: {
		movesLeft: (left: number, total: number) =>
			`${left} of ${total} move${total === 1 ? '' : 's'} left`,
		moveRefused: 'Move not allowed.',
		coins: 'Coins',
		placeAt: (cellKey: string) => `Place at ${cellKey}`,
		coinAt: (cellKey: string) => `Coin at ${cellKey}`,
		coinsInRow: 'Coins in a row',
		coinInSlot: (color: 'orange' | 'blue', slot: number) =>
			`${color === 'orange' ? 'Orange' : 'Blue'} coin, slot ${slot}`,
		pegs: 'Pegs',
		jumpTo: (hole: number, marked: boolean) =>
			marked ? `Jump to marked hole ${hole}` : `Jump to hole ${hole}`,
		pegAt: (hole: number) => `Peg at hole ${hole}`,
		markedHole: (hole: number) => `Goal mark at hole ${hole}`,
		twoFlocks: 'Two flocks in a row',
		flockInSlot: (facing: 1 | -1, slot: number) =>
			`${facing === 1 ? 'Walks right' : 'Walks left'}, slot ${slot}`,
		sticks: 'Sticks',
		layAt: (edge: string) => `Lay stick at ${edge}`,
		stickAt: (edge: string, relocating: boolean) =>
			relocating ? `Stick at ${edge}` : `Stick at ${edge}, remove`
	}
} as const;
