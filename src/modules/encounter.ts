import {
    DEFEAT_LINES,
    DICE_PER_PLAYER,
    FIRST_DIE_ID,
    INTRO_LINES,
    PLAYER_HP,
    VICTORY_LINES,
    WARDEN_ID,
    actionById,
    wardenMaxHp,
} from "./8-config";
import { applyStep, buildSteps, judge, partyAndWardenDown } from "./combat";
import { rollFaces } from "./dice";
import { createOpponentPlan, describePlan } from "./opponent";
import { type Rng } from "./u-rng";
import { createPlayers } from "./session";
import { activePlayer, hostOf, playerById, pushLog, updatePlayer } from "./state";
import { type Die, type DialogueKind, type Game, type Phase, type Result } from "./9-types";

//---------------------------------------------------------------------------

export function beginGame(names: readonly string[]): Game {
    const players = createPlayers(names, PLAYER_HP);
    const maxHp = wardenMaxHp(players.length);
    return {
        round: 1,
        phase: 'dialogue',
        players,
        warden: { id: WARDEN_ID, name: 'Warden', hp: maxHp, maxHp, block: 0 },
        turnOrder: players.map((player) => player.id),
        activePlayerId: null,
        pendingActionId: null,
        opponentPlan: null,
        steps: [],
        stepIndex: 0,
        log: [],
        dialogueKind: 'intro',
        dialogueIndex: 0,
        result: null,
        nextDieId: FIRST_DIE_ID,
        lastHitId: null,
    };
}

export function dialogueLines(game: Game): readonly string[] {
    if (game.dialogueKind === 'victory') return VICTORY_LINES;
    if (game.dialogueKind === 'defeat') return DEFEAT_LINES;
    return INTRO_LINES;
}

export function advanceDialogue(game: Game): Game {
    if (game.phase !== 'dialogue') return game;
    const lines = dialogueLines(game);
    if (game.dialogueIndex < lines.length - 1) {
        return { ...game, dialogueIndex: game.dialogueIndex + 1 };
    }
    return finishDialogue(game);
}

export function skipDialogue(game: Game): Game {
    if (game.phase !== 'dialogue') return game;
    return finishDialogue(pushLog(game, `${hostOf(game).name} skips the dialogue.`));
}

//---------------------------------------------------------------------------

export function rollDice(game: Game, rng: Rng): Game {
    if (game.phase !== 'roll') return game;
    const turnOrder = game.turnOrder.filter((id) => playerById(game, id).hp > 0);
    if (turnOrder.length === 0) return enterOutro(game, 'defeat');

    let nextDieId = game.nextDieId;
    const rolled: { id: number; faces: number[]; }[] = [];
    const diceByPlayer = new Map<number, readonly Die[]>();
    for (const id of turnOrder) {
        const faces = rollFaces(rng, DICE_PER_PLAYER);
        const dice = faces.map((face) => {
            const die = { id: nextDieId, face, spent: false };
            nextDieId += 1;
            return die;
        });
        diceByPlayer.set(id, dice);
        rolled.push({ id, faces });
    }

    let draft: Game = {
        ...game,
        players: game.players.map((player) => {
            const dice = diceByPlayer.get(player.id);
            if (!dice) return { ...player, dice: [], queue: [], queueLocked: true, block: 0 };
            return { ...player, dice, queue: [], queueLocked: false, block: 0 };
        }),
        turnOrder,
        nextDieId,
        warden: { ...game.warden, block: 0 },
        opponentPlan: null,
        steps: [],
        stepIndex: 0,
        pendingActionId: null,
        activePlayerId: turnOrder[0] ?? null,
        lastHitId: null,
    };

    const plan = createOpponentPlan(draft, rng);
    draft = {
        ...draft,
        opponentPlan: plan,
        warden: { ...draft.warden, block: plan.unused ?? 0 },
        phase: 'plan',
    };
    let logged = pushLog(draft, `Round ${draft.round}. The nave draws breath.`);
    for (const entry of rolled) {
        logged = pushLog(logged, `${playerById(logged, entry.id).name} rolls ${entry.faces.join(', ')}.`);
    }
    for (const line of describePlan(logged, plan)) logged = pushLog(logged, line);
    return logged;
}

export function selectAction(game: Game, actionId: number): Game {
    if (game.phase !== 'plan') return game;
    const player = activePlayer(game);
    if (!player) return game;
    if (player.queueLocked) return pushLog(game, `${player.name}'s queue is locked.`);
    const action = actionById(actionId);
    if (game.pendingActionId === action.id) return { ...game, pendingActionId: null };
    return { ...game, pendingActionId: action.id };
}

export function spendDie(game: Game, dieId: number): Game {
    if (game.phase !== 'plan') return game;
    const player = activePlayer(game);
    if (!player) return game;
    if (player.queueLocked) return pushLog(game, `${player.name}'s queue is locked.`);
    if (game.pendingActionId == null) return pushLog(game, 'Choose an action, then a die.');
    const action = actionById(game.pendingActionId);
    const die = player.dice.find((candidate) => candidate.id === dieId);
    if (!die) return pushLog(game, 'That die belongs to someone else.');
    if (die.spent) return pushLog(game, 'That die is already in the queue.');
    if (die.face < action.tier) {
        return pushLog(
            game,
            `${action.name} needs a die of ${action.tier} or higher. This die shows ${die.face}.`,
        );
    }
    return updatePlayer(
        { ...game, pendingActionId: null },
        player.id,
        (current) => ({
            ...current,
            dice: current.dice.map((candidate) =>
                candidate.id === die.id ? { ...candidate, spent: true } : candidate,
            ),
            queue: [
                ...current.queue,
                { actionId: action.id, name: action.name, face: die.face, dieId: die.id },
            ],
        }),
    );
}

export function moveQueue(game: Game, index: number, dir: -1 | 1): Game {
    if (game.phase !== 'plan') return game;
    const player = activePlayer(game);
    if (!player) return game;
    if (player.queueLocked) return pushLog(game, `${player.name}'s queue is locked.`);
    const next = index + dir;
    if (index < 0 || next < 0 || index >= player.queue.length || next >= player.queue.length) return game;
    const queue = [...player.queue];
    const [item] = queue.splice(index, 1);
    if (!item) return game;
    queue.splice(next, 0, item);
    return updatePlayer(game, player.id, (current) => ({ ...current, queue }));
}

export function lockQueue(game: Game): Game {
    if (game.phase !== 'plan') return game;
    const player = activePlayer(game);
    if (!player || player.queueLocked) return game;
    const unspent = player.dice.filter((die) => !die.spent).length;
    const locked = updatePlayer({ ...game, pendingActionId: null }, player.id, (current) => ({
        ...current,
        queueLocked: true,
    }));
    const next = nextPlanner(locked, player.id);
    const spentNote =
        unspent > 0
            ? ` ${unspent} unspent ${unspent === 1 ? 'die is' : 'dice are'} lost.`
            : '';
    if (!next) {
        return pushLog(
            { ...locked, activePlayerId: null, phase: 'confirm' },
            `${player.name} locks the queue.${spentNote} The host may confirm the order.`,
        );
    }
    return pushLog(
        { ...locked, activePlayerId: next.id },
        `${player.name} locks the queue.${spentNote} ${next.name} plans next.`,
    );
}

export function moveTurn(game: Game, index: number, dir: -1 | 1): Game {
    if (game.phase !== 'confirm') return game;
    const next = index + dir;
    if (index < 0 || next < 0 || index >= game.turnOrder.length || next >= game.turnOrder.length) {
        return game;
    }
    const turnOrder = [...game.turnOrder];
    const [id] = turnOrder.splice(index, 1);
    if (id == null) return game;
    turnOrder.splice(next, 0, id);
    return { ...game, turnOrder };
}

export function confirmOrder(game: Game): Game {
    if (game.phase !== 'confirm') return game;
    const names = game.turnOrder.map((id) => playerById(game, id).name).join(', ');
    return pushLog(
        { ...game, phase: 'resolve', steps: buildSteps(game), stepIndex: 0 },
        `${hostOf(game).name} confirms the order: ${names}.`,
    );
}

export function resolveNext(game: Game, rng: Rng): Game {
    if (game.phase !== 'resolve') return game;
    const step = game.steps[game.stepIndex];
    if (!step) return game;
    if (step.kind === 'end-round') return endRound(game);
    const next = applyStep(game, step, rng);
    const verdict = judge(next);
    if (verdict) return enterOutro(next, verdict);
    return { ...next, stepIndex: game.stepIndex + 1 };
}

export function resolveRound(game: Game, rng: Rng): Game {
    let current = game;
    for (let guard = 0; current.phase === 'resolve' && guard < 40; guard += 1) {
        current = resolveNext(current, rng);
    }
    return current;
}

function endRound(game: Game): Game {
    const cleared: Game = {
        ...game,
        players: game.players.map((player) => ({ ...player, block: 0 })),
        warden: { ...game.warden, block: 0 },
        phase: 'roll',
        round: game.round + 1,
        steps: [],
        stepIndex: 0,
        opponentPlan: null,
        pendingActionId: null,
        activePlayerId: null,
        lastHitId: null,
    };
    return pushLog(cleared, 'Guard fades. The round ends.');
}

function finishDialogue(game: Game): Game {
    if (game.dialogueKind === 'intro') {
        return { ...game, phase: 'roll', dialogueKind: null, dialogueIndex: 0 };
    }
    const phase: Phase = game.result?.kind === 'defeat' ? 'ending' : 'results';
    return { ...game, phase };
}

function enterOutro(game: Game, kind: Result['kind']): Game {
    const simultaneous = partyAndWardenDown(game);
    const line = simultaneous
        ? 'The last blow takes both sides. Victory takes precedence.'
        : kind === 'victory'
            ? 'The warden falls.'
            : 'The party has fallen.';
    const dialogueKind: DialogueKind = kind;
    return pushLog(
        {
            ...game,
            phase: 'dialogue',
            result: { kind, simultaneous, rounds: game.round },
            dialogueKind,
            dialogueIndex: 0,
            pendingActionId: null,
            activePlayerId: null,
        },
        line,
    );
}

function nextPlanner(game: Game, currentId: number): Game['players'][number] | null {
    const start = game.turnOrder.indexOf(currentId);
    for (let offset = 1; offset <= game.turnOrder.length; offset += 1) {
        const id = game.turnOrder[(start + offset) % game.turnOrder.length];
        if (id == null) continue;
        const player = game.players.find((candidate) => candidate.id === id);
        if (player && player.hp > 0 && !player.queueLocked) return player;
    }
    return null;
}
