export type EngineId = 'coins' | 'sticks' | 'jump';

/** Difficulty breath: 0 calm, 1 firmer, 2 spike. */
export type Band = 0 | 1 | 2;

export type Primitive =
	'drag' | 'snap' | 'tap-select' | 'move-edge' | 'remove-edge' | 'jump-remove' | 'budget';

/** Everything needed to rebuild the dealt start of the current cell. */
export interface DealPin {
	engineId: EngineId;
	seed: number;
	band: Band;
}

export interface DealMeta {
	kind: string;
	band: Band;
	/** Upper bound on moves for a known solution. */
	par?: number;
}

export interface Deal<S> {
	initialState: S;
	rulesText: string;
	/** Sparser line for later in the stream, when the place assumes you know it. */
	rulesTerse?: string;
	meta: DealMeta;
}

export interface Engine<S, A> {
	id: EngineId;
	title: string;
	pack: 'A' | 'B';
	kinds: readonly string[];
	primitives: readonly Primitive[];
	deal(seed: number, band: Band): Deal<S>;
	legalMove(state: S, action: A): boolean;
	apply(state: S, action: A): S;
	isSolved(state: S): boolean;
	/** Only true when the goal is provably out of reach. */
	isUnsolvable(state: S): boolean;
	/** The plain fact shown in place of the rule when `isUnsolvable` holds. Never a verdict. */
	deadEndText(state: S): string;
	serialize(state: S): unknown;
	deserialize(data: unknown): S | null;
}

export type AnyEngine = Engine<unknown, unknown>;
