import { describe, expect, it } from "vitest";
import { apply, initialState } from "../src/modules/app";
import { BRACE_BLOCK, JUDGMENT_DAMAGE, RECKLESS_BONUS, RECKLESS_SELF } from "../src/modules/8-config";
import { resolveNext } from "../src/modules/encounter";
import { type Rng } from "../src/modules/u-rng";
import { type AppState, type Game } from "../src/modules/9-types";

const PLAYER_SAFE = 18;

describe('roster', () => {
    it('stops at four acolytes and promotes the next registration when the host leaves', () => {
        let state = initialState();
        for (let i = 0; i < 3; i += 1) state = apply(state, { type: 'add-player', names: namesOf(state) });
        expect(namesOf(state)).toHaveLength(4);
        const capped = apply(state, { type: 'add-player', names: namesOf(state) });
        expect(namesOf(capped)).toHaveLength(4);
        const removed = apply(capped, { type: 'remove-player', names: namesOf(capped), index: 0 });
        expect(namesOf(removed)[0]).toBe('Acolyte 2');
    });

    it('makes the first registered acolyte the host and opens on dialogue', () => {
        const started = apply(initialState(), { type: 'begin', names: ['Ada', 'Bo'] });
        const current = game(started);
        expect(current.players[0]?.isHost).toBe(true);
        expect(current.players[0]?.name).toBe('Ada');
        expect(current.players[1]?.isHost).toBe(false);
        expect(current.phase).toBe('dialogue');
    });
});

describe('a full round', () => {
    it('locks, holds a die as guard, resolves the primary action after the acolytes', () => {
        let state = apply(initialState(), { type: 'begin', names: ['Ada'] });
        state = apply(state, { type: 'skip-dialogue' });
        expect(game(state).phase).toBe('roll');

        state = apply(state, { type: 'roll' }, scripted([0.5, 0.5, 0.5, 0.9, 0.4, 0]));
        const rolled = game(state);
        expect(rolled.phase).toBe('plan');
        expect(rolled.warden.block).toBe(5);
        expect(rolled.opponentPlan?.cards[0]?.primary).toBe(true);
        expect(rolled.opponentPlan?.cards[0]?.name).toBe('Crush');
        expect(rolled.opponentPlan?.cards).toHaveLength(1);
        expect(rolled.log.some((line) => line.includes("warden's own guard"))).toBe(true);

        state = apply(state, { type: 'select-action', actionId: 4 });
        state = apply(state, { type: 'spend-die', dieId: 1000 });
        expect(game(state).players[0]?.queue).toHaveLength(0);
        expect(game(state).log.some((line) => line.includes('Judgment needs a die'))).toBe(true);

        state = apply(state, { type: 'select-action', actionId: 1 });
        state = apply(state, { type: 'spend-die', dieId: 1000 });
        state = apply(state, { type: 'select-action', actionId: 1 });
        state = apply(state, { type: 'spend-die', dieId: 1001 });
        expect(game(state).players[0]?.queue).toHaveLength(2);

        state = apply(state, { type: 'lock' });
        const locked = game(state);
        expect(locked.phase).toBe('confirm');
        expect(locked.players[0]?.queueLocked).toBe(true);
        const tampered = game(apply({ screen: 'play', game: { ...locked, activePlayerId: 1, phase: 'plan' } }, { type: 'spend-die', dieId: 1000 }));
        expect(tampered.players[0]?.queue).toHaveLength(2);
        expect(tampered.log.at(-1)).toContain('locked');

        state = apply(state, { type: 'confirm' });
        const third = game(state).steps[2];
        expect(third?.kind).toBe('opponent');
        expect(third?.kind === 'opponent' && third.primary).toBe(true);
        expect(game(state).steps[0]).toMatchObject({ kind: 'player', dieId: 1000 });
        expect(third).toMatchObject({ dieIndex: 0 });

        state = apply(state, { type: 'resolve-next' });
        expect(game(state).warden.hp).toBe(42);
        state = apply(state, { type: 'resolve-next' });
        expect(game(state).warden.hp).toBe(35);
        state = apply(state, { type: 'resolve-next' });
        expect(game(state).players[0]?.hp).toBe(19);
        state = apply(state, { type: 'resolve-next' });
        expect(game(state).phase).toBe('roll');
        expect(game(state).round).toBe(2);
        expect(game(state).warden.block).toBe(0);
    });
});

describe('outcomes', () => {
    it('stops the warden from answering once it falls', () => {
        const base = started(['Ada']);
        const wounded: Game = {
            ...base,
            phase: 'resolve',
            stepIndex: 0,
            warden: { ...base.warden, hp: 1, block: 0 },
            players: base.players.map((player) => ({ ...player, hp: PLAYER_SAFE, block: 0 })),
            steps: [
                { kind: 'player', playerId: 1, actionId: 1, name: 'Strike', face: 4, dieId: 1000 },
                { kind: 'opponent', cardId: 101, cardName: 'Smite', face: 6, targetId: 1, primary: true, damage: 6, dieIndex: 0 },
                { kind: 'end-round' },
            ],
        };
        const resolved = resolveNext(wounded, scripted([]));
        expect(resolved.result?.kind).toBe('victory');
        expect(resolved.players[0]?.hp).toBe(PLAYER_SAFE);
        expect(resolved.phase).toBe('dialogue');
    });

    it('keeps victory when the last blow drops both sides', () => {
        const base = started(['Ada']);
        const reckless: Game = {
            ...base,
            phase: 'resolve',
            stepIndex: 0,
            warden: { ...base.warden, hp: 6, block: 0 },
            players: base.players.map((player) => ({ ...player, hp: RECKLESS_SELF, block: 0 })),
            steps: [
                { kind: 'player', playerId: 1, actionId: 5, name: 'Reckless', face: 9, dieId: 1000 },
                { kind: 'end-round' },
            ],
        };
        const resolved = resolveNext(reckless, scripted([]));
        expect(resolved.warden.hp).toBe(0);
        expect(resolved.players[0]?.hp).toBe(0);
        expect(resolved.result?.kind).toBe('victory');
        expect(resolved.result?.simultaneous).toBe(true);
        expect(9 + RECKLESS_BONUS).toBe(17);
        expect(JUDGMENT_DAMAGE).toBe(20);
        expect(BRACE_BLOCK).toBe(2);
    });

    it('retargets a warden card aimed at a fallen acolyte', () => {
        const base = started(['Ada', 'Bo']);
        const prepared: Game = {
            ...base,
            phase: 'resolve',
            stepIndex: 0,
            players: base.players.map((player) => (player.id === 1 ? { ...player, hp: 0 } : { ...player, hp: 10, block: 0 })),
            steps: [{ kind: 'opponent', cardId: 101, cardName: 'Smite', face: 4, targetId: 1, primary: true, damage: 4, dieIndex: 0 }],
        };
        const resolved = resolveNext(prepared, scripted([0]));
        expect(resolved.players[1]?.hp).toBe(6);
        expect(resolved.log.some((line) => line.includes('Fallback: it retargets Bo'))).toBe(true);
    });

    it('gives a fallen party dialogue first, then a dedicated ending', () => {
        const base = started(['Ada']);
        const doomed: Game = {
            ...base,
            phase: 'resolve',
            stepIndex: 0,
            warden: { ...base.warden, hp: 20, block: 0 },
            players: base.players.map((player) => ({ ...player, hp: 2, block: 0 })),
            steps: [{ kind: 'opponent', cardId: 101, cardName: 'Smite', face: 4, targetId: 1, primary: true, damage: 4, dieIndex: 0 }],
        };
        const resolved = resolveNext(doomed, scripted([]));
        expect(resolved.result?.kind).toBe('defeat');
        expect(resolved.phase).toBe('dialogue');
        const ended = apply({ screen: 'play', game: resolved }, { type: 'continue' });
        expect(ended.screen === 'play' && ended.game.phase).toBe('ending');
    });
});

function started(names: string[]): Game {
    return game(apply(apply(initialState(), { type: 'begin', names }), { type: 'skip-dialogue' }));
}

function game(state: AppState): Game {
    if (state.screen !== 'play') throw new Error('expected the encounter');
    return state.game;
}

function namesOf(state: AppState): readonly string[] {
    return state.screen === 'roster' ? state.names : state.game.players.map((player) => player.name);
}

function scripted(values: readonly number[]): Rng {
    let index = 0;
    return {
        next() {
            const value = values[index];
            if (value == null) throw new Error(`RNG exhausted at call ${index + 1}`);
            index += 1;
            return value;
        },
    };
}
