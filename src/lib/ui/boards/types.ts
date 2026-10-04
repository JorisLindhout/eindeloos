export interface BoardProps<S, A> {
	board: S;
	/** Returns false when the move was refused. */
	act: (action: A) => boolean;
	/** True during the win settle; hands off. */
	locked: boolean;
}

export function onActivate(e: KeyboardEvent, fn: () => void): void {
	if (e.key === 'Enter' || e.key === ' ') {
		e.preventDefault();
		fn();
	}
}
