export interface Enamel {
	face: string;
	deep: string;
	light: string;
}

export const ENAMEL: readonly Enamel[] = [
	{ face: '#e8603f', deep: '#b13f20', light: '#ffc0a6' },
	{ face: '#f1ab3a', deep: '#bd7a10', light: '#ffe3a6' },
	{ face: '#2fa595', deep: '#1a7066', light: '#a6e8dd' },
	{ face: '#4a78d6', deep: '#2b4f9f', light: '#bcd0ff' }
];

export const WARM = ENAMEL[0];
export const COOL = ENAMEL[2];

export const WOOD = { light: '#f0d3a0', mid: '#dcae6c', deep: '#b07c3c', grain: '#c99456' };

export const STICK_HEAD = '#c94a30';
