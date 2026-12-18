import { atmosphere, settleMs, useTerseRules } from '../core/atmosphere.ts';
import { clearSave, loadSave, writeSave, type SaveStorage } from '../core/persistence.ts';
import { pinFor } from '../core/stream.ts';
import type { AnyEngine, Deal, DealPin } from '../core/types.ts';
import { ENGINES } from '../engines/index.ts';

type Schedule = (fn: () => void, ms: number) => unknown;

function dealFor(pin: DealPin): Deal<unknown> {
	return ENGINES[pin.engineId].deal(pin.seed, pin.band);
}

/**
 * The hidden stream. Only a solve moves `n` forward; Again and refresh keep the cell.
 * The next cell is persisted the moment a solve lands, so leaving mid-settle cannot undo it.
 */
export class Game {
	n = $state(0);
	pin: DealPin = $state.raw(pinFor(0));
	deal: Deal<unknown> = $state.raw(dealFor(pinFor(0)));
	state: unknown = $state.raw(null);
	ready = $state(false);
	settling = $state(false);
	/** Changes whenever a board should be dealt fresh (new cell or Again). */
	dealKey = $state(0);
	/** Increments whenever an illegal move is refused, for screen-reader feedback. */
	refusedCount = $state(0);

	engine: AnyEngine = $derived(ENGINES[this.pin.engineId]);
	unsolvable = $derived(this.ready && !this.settling && this.engine.isUnsolvable(this.state));
	/** What the rule line says instead, once the board is provably stuck. */
	deadEnd = $derived(this.unsolvable ? this.engine.deadEndText(this.state) : null);
	rules = $derived(
		useTerseRules(this.n) && this.deal.rulesTerse ? this.deal.rulesTerse : this.deal.rulesText
	);
	mood = $derived(atmosphere(this.n));

	#storage: SaveStorage | undefined;
	#schedule: Schedule;

	constructor(storage?: SaveStorage, schedule: Schedule = (fn, ms) => setTimeout(fn, ms)) {
		this.#storage = storage;
		this.#schedule = schedule;
	}

	load(): void {
		const save = loadSave(this.#storage);
		if (save) {
			const pin: DealPin = { engineId: save.engineId, seed: save.seed, band: save.band };
			const deal = dealFor(pin);
			const restored = ENGINES[pin.engineId].deserialize(save.state);
			this.n = save.streamIndex;
			this.pin = pin;
			this.deal = deal;
			this.state = restored ?? deal.initialState;
		} else {
			this.#enter(0);
		}
		this.ready = true;
		this.#persist();
	}

	/** Try a move. Illegal moves change nothing and return false. */
	act(action: unknown): boolean {
		if (!this.ready || this.settling) return false;
		if (!this.engine.legalMove(this.state, action)) {
			this.refusedCount++;
			return false;
		}
		this.refusedCount = 0;
		this.state = this.engine.apply(this.state, action);
		if (this.engine.isSolved(this.state)) this.#settle();
		else this.#persist();
		return true;
	}

	/** Same cell, dealt again. */
	again(): void {
		if (!this.ready || this.settling) return;
		this.refusedCount = 0;
		this.state = this.deal.initialState;
		this.dealKey++;
		this.#persist();
	}

	/** Dev only: load a specific deal without touching saved progress. */
	loadPin(pin: DealPin, n = 0): void {
		this.refusedCount = 0;
		this.n = n;
		this.pin = pin;
		this.deal = dealFor(pin);
		this.state = this.deal.initialState;
		this.dealKey++;
		this.ready = true;
	}

	/** Dev only: leave without solving. */
	skip(): void {
		if (!this.settling) this.#enter(this.n + 1);
	}

	/** Dev only: forget everything. */
	forget(): void {
		clearSave(this.#storage);
		this.#enter(0);
	}

	#settle(): void {
		this.settling = true;
		const next = this.n + 1;
		const pin = pinFor(next);
		writeSave(this.#storage, {
			streamIndex: next,
			...pin,
			state: ENGINES[pin.engineId].serialize(dealFor(pin).initialState)
		});
		this.#schedule(() => {
			this.#enter(next);
			this.settling = false;
		}, settleMs(this.n));
	}

	#enter(n: number): void {
		this.refusedCount = 0;
		this.n = n;
		this.pin = pinFor(n);
		this.deal = dealFor(this.pin);
		this.state = this.deal.initialState;
		this.dealKey++;
		this.#persist();
	}

	#persist(): void {
		writeSave(this.#storage, {
			streamIndex: this.n,
			...this.pin,
			state: this.engine.serialize(this.state)
		});
	}
}
