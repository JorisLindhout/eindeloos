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
