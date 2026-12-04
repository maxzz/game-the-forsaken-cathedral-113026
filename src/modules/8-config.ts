import { type ActionDef, type Phase } from "./9-types";

/**
 * Every number and formula in this file is a prototype stand-in.
 * The handoff approves policy labels (victory requires all opponents,
 * queues lock, the host confirms order each round) and leaves the
 * actual tiers, health, and damage unspecified. Do not treat these
 * values as design canon.
 *
 * The dice are d12. Health and flat amounts are twice the old d6 values,
 * and a d6 tier t became 2t - 1, which keeps the odds of meeting it.
 */
export const PLAYER_HP = 36;
export const WARDEN_HP_BASE = 44;
export const WARDEN_HP_PER_EXTRA_PLAYER = 20;
export const DICE_PER_PLAYER = 2;
export const HYMN_HEAL = 6;
export const JUDGMENT_DAMAGE = 20;
export const RECKLESS_BONUS = 8;
export const RECKLESS_SELF = 8;
export const CRUSH_BONUS = 6;
export const CRUSH_TIER = 7;
export const BRACE_BLOCK = 2;
export const SMITE_ID = 101;
export const CRUSH_ID = 102;
export const WARDEN_ID = 100;
export const FIRST_DIE_ID = 1000;

export const PLAYER_ACTIONS: readonly ActionDef[] = [
    { id: 1, name: 'Strike', tier: 1, kind: 'strike', summary: 'Die as damage.' },
    { id: 2, name: 'Guard', tier: 1, kind: 'guard', summary: 'Die as block.' },
    { id: 3, name: 'Hymn', tier: 7, kind: 'hymn', summary: `Recover ${HYMN_HEAL}.` },
    { id: 5, name: 'Reckless', tier: 9, kind: 'reckless', summary: `Hit +${RECKLESS_BONUS}, lose ${RECKLESS_SELF}.` },
    { id: 4, name: 'Judgment', tier: 11, kind: 'judgment', summary: `Deal ${JUDGMENT_DAMAGE}.` },
];

//---------------------------------------------------------------------------

export function actionById(id: number): ActionDef {
    const found = PLAYER_ACTIONS.find((action) => action.id === id);
    if (!found) throw new Error(`Unknown action ${id}`);
    return found;
}

export function wardenMaxHp(playerCount: number): number {
    return WARDEN_HP_BASE + Math.max(0, playerCount - 1) * WARDEN_HP_PER_EXTRA_PLAYER;
}

//---------------------------------------------------------------------------

export const INTRO_LINES = [
    'Moonlight falls through the broken rose. The warden of the nave does not kneel.',
    'Roll, queue what you will do, and lock it. A locked queue cannot be unsaid.',
    'The host confirms the order. Then each blow lands, one at a time.',
] as const;

export const VICTORY_LINES = [
    'The warden sinks. For a moment the nave belongs to the living.',
] as const;

export const DEFEAT_LINES = [
    'The party has fallen. How defeat works was left open; this prototype ends the campaign here.',
] as const;

export const PHASE_CAPTION: Record<Phase, string> = {
    dialogue: 'Dialogue sits over the nave. Continue, or the host may skip.',
    roll: 'Roll the dice. The warden prepares where everyone can see it.',
    plan: 'Queue the active acolyte, then lock. A lock cannot be undone.',
    confirm: 'The host confirms this round’s order. The preparation stays visible.',
    resolve: 'One action at a time. The warden’s primary action leads its own.',
    results: 'The encounter is over.',
    ending: 'The campaign ends here.',
};
