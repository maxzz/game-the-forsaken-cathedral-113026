import {
    BRACE_BLOCK,
    HYMN_HEAL,
    JUDGMENT_DAMAGE,
    RECKLESS_BONUS,
    RECKLESS_SELF,
    actionById,
} from "./8-config";
import { type Rng } from "./u-rng";
import { livingPlayers, playerById, pushLog, updatePlayer, updateWarden } from "./state";
import { type Game, type Player, type Step } from "./9-types";

export interface Hit {
    readonly hp: number;
    readonly block: number;
    readonly dealt: number;
    readonly absorbed: number;
}

//---------------------------------------------------------------------------

export function applyDamage(hp: number, block: number, amount: number): Hit {
    const absorbed = Math.min(Math.max(block, 0), Math.max(amount, 0));
    const dealt = Math.max(amount, 0) - absorbed;
    return {
        hp: Math.max(0, hp - dealt),
        block: Math.max(block, 0) - absorbed,
        dealt,
        absorbed,
    };
}

//---------------------------------------------------------------------------

export function buildSteps(game: Game): Step[] {
    const steps: Step[] = [];
    for (const playerId of game.turnOrder) {
        const player = playerById(game, playerId);
        if (player.hp <= 0) continue;
        for (const action of player.queue) {
            steps.push({
                kind: 'player',
                playerId,
                actionId: action.actionId,
                name: action.name,
                face: action.face,
                dieId: action.dieId,
            });
        }
    }
    game.opponentPlan?.cards.forEach((card, dieIndex) => {
        steps.push({
            kind: 'opponent',
            cardId: card.cardId,
            cardName: card.name,
            face: card.face,
            targetId: card.targetId,
            primary: card.primary,
            damage: card.damage,
            dieIndex,
        });
    });
    steps.push({ kind: 'end-round' });
    return steps;
}

export function describeStep(game: Game, step: Step): string {
    if (step.kind === 'end-round') return 'Guard fades';
    if (step.kind === 'player') {
        return `${playerById(game, step.playerId).name} · ${step.name} · die ${step.face}`;
    }
    const target = game.players.find((player) => player.id === step.targetId);
    const lead = step.primary ? 'Primary · ' : '';
    return `${lead}Warden · ${step.cardName} · ${step.damage} · ${target?.name ?? 'nobody'}`;
}

//---------------------------------------------------------------------------

/** Victory if the warden is down. A fallen party is defeat only while the warden still stands. */
export function judge(game: Game): 'victory' | 'defeat' | null {
    if (game.warden.hp <= 0) return 'victory';
    if (game.players.every((player) => player.hp <= 0)) return 'defeat';
    return null;
}

export function partyAndWardenDown(game: Game): boolean {
    return game.warden.hp <= 0 && game.players.every((player) => player.hp <= 0);
}

export function applyStep(game: Game, step: Step, rng: Rng): Game {
    if (step.kind === 'end-round') return game;
    if (step.kind === 'opponent') return resolveOpponent(game, step, rng);
    return resolvePlayer(game, step);
}

function resolvePlayer(game: Game, step: Extract<Step, { kind: 'player'; }>): Game {
    const player = playerById(game, step.playerId);
    const action = actionById(step.actionId);
    if (player.hp <= 0) {
        return pushLog(game, `${player.name} has fallen. ${action.name} is skipped.`);
    }
    const attack = action.kind === 'strike' || action.kind === 'judgment' || action.kind === 'reckless';
    if (attack && game.warden.hp <= 0) {
        return braceFallback(game, player, `${action.name} is invalidated: the warden has already fallen.`);
    }
    switch (action.kind) {
        case 'strike':
            return strike(game, player, step.face);
        case 'guard':
            return guard(game, player, step.face);
        case 'hymn':
            return hymn(game, player, step.face);
        case 'judgment':
            return judgment(game, player, step.face);
        case 'reckless':
            return reckless(game, player, step.face);
    }
}

function strike(game: Game, player: Player, face: number): Game {
    const before = game.warden.hp;
    const hit = applyDamage(game.warden.hp, game.warden.block, face);
    const next = updateWarden(game, (warden) => ({ ...warden, hp: hit.hp, block: hit.block }));
    return pushLog(
        { ...next, lastHitId: contactId(game.warden.id, hit) },
        `${player.name} spends ${face} on Strike. The warden takes ${hit.dealt}${blocked(hit)}. ${before} → ${hit.hp}.`,
    );
}

function guard(game: Game, player: Player, face: number): Game {
    const block = player.block + face;
    return pushLog(
        updatePlayer(game, player.id, (current) => ({ ...current, block })),
        `${player.name} spends ${face} on Guard. Block is now ${block}.`,
    );
}

function hymn(game: Game, player: Player, face: number): Game {
    const healed = Math.min(HYMN_HEAL, player.maxHp - player.hp);
    if (healed <= 0) {
        return pushLog(game, `${player.name} spends ${face} on Hymn, already unwounded.`);
    }
    const hp = player.hp + healed;
    return pushLog(
        updatePlayer(game, player.id, (current) => ({ ...current, hp })),
        `${player.name} spends ${face} on Hymn and recovers ${healed}. ${player.hp} → ${hp}.`,
    );
}

function judgment(game: Game, player: Player, face: number): Game {
    const before = game.warden.hp;
    const hit = applyDamage(game.warden.hp, game.warden.block, JUDGMENT_DAMAGE);
    const next = updateWarden(game, (warden) => ({ ...warden, hp: hit.hp, block: hit.block }));
    return pushLog(
        { ...next, lastHitId: contactId(game.warden.id, hit) },
        `${player.name} spends ${face} on Judgment for ${JUDGMENT_DAMAGE}. The warden takes ${hit.dealt}${blocked(hit)}. ${before} → ${hit.hp}.`,
    );
}

function reckless(game: Game, player: Player, face: number): Game {
    const amount = face + RECKLESS_BONUS;
    const before = game.warden.hp;
    const hit = applyDamage(game.warden.hp, game.warden.block, amount);
    let next = updateWarden(game, (warden) => ({ ...warden, hp: hit.hp, block: hit.block }));
    const self = applyDamage(player.hp, 0, RECKLESS_SELF);
    next = updatePlayer(next, player.id, (current) => ({ ...current, hp: self.hp }));
    const lastHitId = hit.dealt > 0 ? game.warden.id : self.dealt > 0 ? player.id : game.lastHitId;
    return pushLog(
        { ...next, lastHitId },
        `${player.name} spends ${face} on Reckless for ${amount} and suffers ${self.dealt}. The warden takes ${hit.dealt}${blocked(hit)}. ${before} → ${hit.hp}. ${player.name} is at ${self.hp}.`,
    );
}

function resolveOpponent(game: Game, step: Extract<Step, { kind: 'opponent'; }>, rng: Rng): Game {
    const aimed = playerById(game, step.targetId);
    let target = aimed;
    let retargeted = false;
    if (aimed.hp <= 0) {
        const living = livingPlayers(game);
        if (living.length === 0) {
            return pushLog(game, `${step.cardName} is invalidated: nobody remains.`);
        }
        const index = Math.min(living.length - 1, Math.floor(rng.next() * living.length));
        const replacement = living[index];
        if (!replacement) return pushLog(game, `${step.cardName} is invalidated: nobody remains.`);
        target = replacement;
        retargeted = true;
    }
    const before = target.hp;
    const hit = applyDamage(target.hp, target.block, step.damage);
    const next = updatePlayer(game, target.id, (player) => ({ ...player, hp: hit.hp, block: hit.block }));
    const lead = step.primary ? 'Primary ' : '';
    const fallback = retargeted
        ? `${step.cardName} was aimed at ${aimed.name}, who has fallen. Fallback: it retargets ${target.name}. `
        : '';
    return pushLog(
        { ...next, lastHitId: contactId(target.id, hit) },
        `${fallback}${lead}${step.cardName} for ${step.damage} hits ${target.name} for ${hit.dealt}${blocked(hit)}. ${before} → ${hit.hp}.`,
    );
}

function blocked(hit: Hit): string {
    return hit.absorbed > 0 ? ` (${hit.absorbed} blocked)` : '';
}

function contactId(id: number, hit: Hit): number | null {
    return hit.dealt > 0 || hit.absorbed > 0 ? id : null;
}

export function braceFallback(game: Game, player: Player, reason: string): Game {
    const block = player.block + BRACE_BLOCK;
    return pushLog(
        updatePlayer(game, player.id, (current) => ({ ...current, block })),
        `${reason} Fallback: Brace. ${player.name} gains ${BRACE_BLOCK} block (${block}).`,
    );
}
