export interface Die {
    readonly id: number;
    readonly face: number;
    readonly spent: boolean;
}

export interface QueuedAction {
    readonly actionId: number;
    readonly name: string;
    readonly face: number;
    readonly dieId: number;
}

export interface Player {
    readonly id: number;
    readonly name: string;
    readonly isHost: boolean;
    readonly hp: number;
    readonly maxHp: number;
    readonly block: number;
    readonly dice: readonly Die[];
    readonly queue: readonly QueuedAction[];
    readonly queueLocked: boolean;
}

export interface Warden {
    readonly id: number;
    readonly name: string;
    readonly hp: number;
    readonly maxHp: number;
    readonly block: number;
}

export interface PlannedCard {
    readonly cardId: number;
    readonly name: string;
    readonly face: number;
    readonly targetId: number;
    readonly primary: boolean;
    readonly damage: number;
}

export interface OpponentPlan {
    readonly faces: readonly number[];
    readonly unused: number | null;
    readonly cards: readonly PlannedCard[];
}

export type Step =
    | {
        readonly kind: 'player';
        readonly playerId: number;
        readonly actionId: number;
        readonly name: string;
        readonly face: number;
        readonly dieId: number;
    }
    | {
        readonly kind: 'opponent';
        readonly cardId: number;
        readonly cardName: string;
        readonly face: number;
        readonly targetId: number;
        readonly primary: boolean;
        readonly damage: number;
        /** Index into `OpponentPlan.faces`. */
        readonly dieIndex: number;
    }
    | { readonly kind: 'end-round'; };

export interface Result {
    readonly kind: 'victory' | 'defeat';
    readonly simultaneous: boolean;
    readonly rounds: number;
}

export type Phase = 'dialogue' | 'roll' | 'plan' | 'confirm' | 'resolve' | 'results' | 'ending';

export type DialogueKind = 'intro' | 'victory' | 'defeat';

export interface Game {
    readonly round: number;
    readonly phase: Phase;
    readonly players: readonly Player[];
    readonly warden: Warden;
    readonly turnOrder: readonly number[];
    readonly activePlayerId: number | null;
    readonly pendingActionId: number | null;
    readonly opponentPlan: OpponentPlan | null;
    readonly steps: readonly Step[];
    readonly stepIndex: number;
    readonly log: readonly string[];
    readonly dialogueKind: DialogueKind | null;
    readonly dialogueIndex: number;
    readonly result: Result | null;
    readonly nextDieId: number;
    readonly lastHitId: number | null;
}

export type AppState =
    | { readonly screen: 'roster'; readonly names: readonly string[]; }
    | { readonly screen: 'play'; readonly game: Game; };

export type Command =
    | { readonly type: 'add-player'; readonly names: readonly string[]; }
    | { readonly type: 'remove-player'; readonly names: readonly string[]; readonly index: number; }
    | { readonly type: 'move-roster'; readonly names: readonly string[]; readonly index: number; readonly dir: -1 | 1; }
    | { readonly type: 'begin'; readonly names: readonly string[]; }
    | { readonly type: 'roll'; }
    | { readonly type: 'select-action'; readonly actionId: number; }
    | { readonly type: 'spend-die'; readonly dieId: number; }
    | { readonly type: 'move-queue'; readonly index: number; readonly dir: -1 | 1; }
    | { readonly type: 'lock'; }
    | { readonly type: 'move-turn'; readonly index: number; readonly dir: -1 | 1; }
    | { readonly type: 'confirm'; }
    | { readonly type: 'resolve-next'; }
    | { readonly type: 'resolve-round'; }
    | { readonly type: 'continue'; }
    | { readonly type: 'skip-dialogue'; }
    | { readonly type: 'new-campaign'; };

export type ActionKind = 'strike' | 'guard' | 'hymn' | 'judgment' | 'reckless';

export interface ActionDef {
    readonly id: number;
    readonly name: string;
    readonly tier: number;
    readonly kind: ActionKind;
    readonly summary: string;
}
