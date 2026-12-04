import { apply, initialState } from "../modules/app";
import { defaultRng, type Rng } from "../modules/u-rng";
import { type AppState, type Command } from "../modules/9-types";

export type StoreListener = (next: AppState, previous: AppState, command: Command) => void;

//---------------------------------------------------------------------------

/**
 * The only holder of game state. Views send commands and react to changes;
 * they never edit state themselves, so the rules in `modules/` stay the authority.
 */
export class Store {
    private state: AppState = initialState();
    private readonly listeners = new Set<StoreListener>();
    private holds = 0;

    constructor(private readonly rng: Rng = defaultRng) { }

    get current(): AppState {
        return this.state;
    }

    /** True while a presentation is playing; commands wait until it ends. */
    get busy(): boolean {
        return this.holds > 0;
    }

    dispatch(command: Command): boolean {
        if (this.busy) return false;
        const previous = this.state;
        const next = apply(previous, command, this.rng);
        if (next === previous) return false;
        this.state = next;
        for (const listener of this.listeners) listener(next, previous, command);
        return true;
    }

    /** Blocks commands until `work` settles. */
    async hold<T>(work: Promise<T>): Promise<T> {
        this.holds += 1;
        try {
            return await work;
        } finally {
            this.holds -= 1;
        }
    }

    subscribe(listener: StoreListener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
}
