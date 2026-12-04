import {
    advanceDialogue,
    beginGame,
    confirmOrder,
    lockQueue,
    moveQueue,
    moveTurn,
    resolveNext,
    resolveRound,
    rollDice,
    selectAction,
    skipDialogue,
    spendDie,
} from "./encounter";
import { defaultRng, type Rng } from "./u-rng";
import { moveName, normalizeRoster } from "./session";
import { type AppState, type Command, type Game } from "./9-types";

export function initialState(): AppState {
    return { screen: 'roster', names: ['Acolyte'] };
}

export function apply(state: AppState, command: Command, rng: Rng = defaultRng): AppState {
    switch (command.type) {
        case 'add-player':
            return addPlayer(state, command.names);
        case 'remove-player':
            return removePlayer(state, command.names, command.index);
        case 'move-roster':
            return moveRoster(state, command.names, command.index, command.dir);
        case 'begin':
            return begin(state, command.names);
        case 'roll':
            return play(state, (game) => rollDice(game, rng));
        case 'select-action':
            return play(state, (game) => selectAction(game, command.actionId));
        case 'spend-die':
            return play(state, (game) => spendDie(game, command.dieId));
        case 'move-queue':
            return play(state, (game) => moveQueue(game, command.index, command.dir));
        case 'lock':
            return play(state, (game) => lockQueue(game));
        case 'move-turn':
            return play(state, (game) => moveTurn(game, command.index, command.dir));
        case 'confirm':
            return play(state, (game) => confirmOrder(game));
        case 'resolve-next':
            return play(state, (game) => resolveNext(game, rng));
        case 'resolve-round':
            return play(state, (game) => resolveRound(game, rng));
        case 'continue':
            return play(state, (game) => advanceDialogue(game));
        case 'skip-dialogue':
            return play(state, (game) => skipDialogue(game));
        case 'new-campaign':
            if (state.screen !== 'play') return state;
            return { screen: 'roster', names: state.game.players.map((player) => player.name) };
    }
}

function play(state: AppState, change: (game: Game) => Game): AppState {
    if (state.screen !== 'play') return state;
    return { screen: 'play', game: change(state.game) };
}

//---------------------------------------------------------------------------

function addPlayer(state: AppState, names: readonly string[]): AppState {
    if (state.screen !== 'roster') return state;
    const roster = normalizeRoster(names);
    if (roster.length >= 4) return { screen: 'roster', names: roster };
    return { screen: 'roster', names: [...roster, `Acolyte ${roster.length + 1}`] };
}

function removePlayer(state: AppState, names: readonly string[], index: number): AppState {
    if (state.screen !== 'roster') return state;
    const remaining = names.filter((_, candidate) => candidate !== index);
    if (remaining.length < 1) return state;
    return { screen: 'roster', names: normalizeRoster(remaining) };
}

//---------------------------------------------------------------------------

function moveRoster(state: AppState, names: readonly string[], index: number, dir: -1 | 1): AppState {
    if (state.screen !== 'roster') return state;
    return { screen: 'roster', names: moveName(names, index, dir) };
}

function begin(state: AppState, names: readonly string[]): AppState {
    if (state.screen !== 'roster') return state;
    return { screen: 'play', game: beginGame(normalizeRoster(names)) };
}
