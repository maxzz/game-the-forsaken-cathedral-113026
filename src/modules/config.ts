import type { ActionDef, Phase } from './types'

/**
 * Every number and formula in this file is a prototype stand-in.
 * The handoff approves policy labels (victory requires all opponents,
 * queues lock, the host confirms order each round) and leaves the
 * actual tiers, health, and damage unspecified. Do not treat these
 * values as design canon.
 */
export const PLAYER_HP = 18
export const WARDEN_HP_BASE = 22
export const WARDEN_HP_PER_EXTRA_PLAYER = 10
export const DICE_PER_PLAYER = 2
export const HYMN_HEAL = 3
export const JUDGMENT_DAMAGE = 10
export const RECKLESS_BONUS = 4
export const RECKLESS_SELF = 4
export const CRUSH_BONUS = 3
export const CRUSH_TIER = 4
export const BRACE_BLOCK = 1
export const SMITE_ID = 101
export const CRUSH_ID = 102
export const WARDEN_ID = 100
export const FIRST_DIE_ID = 1000

export const PLAYER_ACTIONS: readonly ActionDef[] = [
  { id: 1, name: 'Strike', tier: 1, kind: 'strike', summary: 'Die as damage.' },
  { id: 2, name: 'Guard', tier: 1, kind: 'guard', summary: 'Die as block.' },
  { id: 3, name: 'Hymn', tier: 4, kind: 'hymn', summary: 'Recover 3.' },
  { id: 5, name: 'Reckless', tier: 5, kind: 'reckless', summary: 'Hit +4, lose 4.' },
  { id: 4, name: 'Judgment', tier: 6, kind: 'judgment', summary: 'Deal 10.' },
]

export function actionById(id: number): ActionDef {
  const found = PLAYER_ACTIONS.find((action) => action.id === id)
  if (!found) throw new Error(`Unknown action ${id}`)
  return found
}

export function wardenMaxHp(playerCount: number): number {
  return WARDEN_HP_BASE + Math.max(0, playerCount - 1) * WARDEN_HP_PER_EXTRA_PLAYER
}

export const INTRO_LINES = [
  'Moonlight falls through the broken rose. The warden of the nave does not kneel.',
  'Roll, queue what you will do, and lock it. A locked queue cannot be unsaid.',
  'The host confirms the order. Then each blow lands, one at a time.',
] as const

export const VICTORY_LINES = [
  'The warden sinks. For a moment the nave belongs to the living.',
] as const

export const DEFEAT_LINES = [
  'The party has fallen. How defeat works was left open; this prototype ends the campaign here.',
] as const

export const PHASE_CAPTION: Record<Phase, string> = {
  dialogue: 'Dialogue sits over the nave. Continue, or the host may skip.',
  roll: 'Roll the dice. The warden prepares where everyone can see it.',
  plan: 'Queue the active acolyte, then lock. A lock cannot be undone.',
  confirm: 'The host confirms this round’s order. The preparation stays visible.',
  resolve: 'One action at a time. The warden’s primary action leads its own.',
  results: 'The encounter is over.',
  ending: 'The campaign ends here.',
}
