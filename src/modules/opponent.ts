import { CRUSH_BONUS, CRUSH_ID, CRUSH_TIER, SMITE_ID } from "./8-config";
import { opponentDiceCount, rollFaces } from "./dice";
import { type Rng } from "./u-rng";
import { livingPlayers } from "./state";
import { type Game, type OpponentPlan, type PlannedCard } from "./9-types";

//---------------------------------------------------------------------------

export function createOpponentPlan(game: Game, rng: Rng): OpponentPlan {
    const living = livingPlayers(game);
    if (living.length === 0) throw new Error('The warden prepared with nobody left to face');
    const faces = rollFaces(rng, opponentDiceCount(rng));
    const holdLast = faces.length >= 2;
    const unused = holdLast ? (faces[faces.length - 1] ?? null) : null;
    const used = holdLast ? faces.slice(0, -1) : faces;
    const cards: PlannedCard[] = used.map((face, index) => {
        const primary = index === 0;
        const crush = primary && face >= CRUSH_TIER;
        const targetIndex = Math.min(living.length - 1, Math.floor(rng.next() * living.length));
        const target = living[targetIndex];
        if (!target) throw new Error('The warden prepared without a target');
        return {
            cardId: crush ? CRUSH_ID : SMITE_ID,
            name: crush ? 'Crush' : 'Smite',
            face,
            targetId: target.id,
            primary,
            damage: crush ? face + CRUSH_BONUS : face,
        };
    });
    return { faces, unused, cards };
}

export function describePlan(game: Game, plan: OpponentPlan): string[] {
    const lines = [`The warden rolls ${plan.faces.join(', ')}.`];
    if (plan.unused != null) {
        lines.push(`The last die, ${plan.unused}, is held as the warden's own guard.`);
    }
    for (const card of plan.cards) {
        const target = game.players.find((player) => player.id === card.targetId);
        const role = card.primary ? 'Primary' : 'Follow-up';
        lines.push(`${role}: ${card.name} for ${card.damage} at ${target?.name ?? 'nobody'}.`);
    }
    return lines;
}
