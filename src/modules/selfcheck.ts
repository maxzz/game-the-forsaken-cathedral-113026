import { apply, initialState } from './app'
import { BRACE_BLOCK, JUDGMENT_DAMAGE, RECKLESS_BONUS, RECKLESS_SELF } from './config'
import { resolveNext } from './encounter'
import type { Rng } from './rng'
import type { Game } from './types'

export function runSelfCheck(): void {
  checkRoster()
  checkRound()
  checkVictoryStopsTheWarden()
  checkSimultaneousVictory()
  checkRetarget()
  checkDefeatPresentation()
}

function checkRoster(): void {
  let state = initialState()
  state = apply(state, { type: 'add-player', names: state.screen === 'roster' ? state.names : [] })
  state = apply(state, { type: 'add-player', names: namesOf(state) })
  state = apply(state, { type: 'add-player', names: namesOf(state) })
  assert(namesOf(state).length === 4, 'roster should stop at 4')
  const capped = apply(state, { type: 'add-player', names: namesOf(state) })
  assert(namesOf(capped).length === 4, 'a fifth acolyte must be refused')
  const removed = apply(capped, { type: 'remove-player', names: namesOf(capped), index: 0 })
  assert(namesOf(removed)[0] === 'Acolyte 2', 'removing the host promotes the next registration')

  const started = apply(initialState(), { type: 'begin', names: ['Ada', 'Bo'] })
  assert(started.screen === 'play', 'begin should enter play')
  if (started.screen !== 'play') return
  assert(started.game.players[0]?.isHost === true, 'the first registered acolyte is the host')
  assert(started.game.players[0]?.name === 'Ada', 'host name should be kept')
  assert(started.game.players[1]?.isHost === false, 'only the first acolyte is host')
  assert(started.game.phase === 'dialogue', 'the encounter opens on dialogue')
}

function checkRound(): void {
  let state = apply(initialState(), { type: 'begin', names: ['Ada'] })
  state = apply(state, { type: 'skip-dialogue' })
  assert(game(state).phase === 'roll', 'the host skip should reach the roll')
  state = apply(state, { type: 'roll' }, scripted([0.5, 0.5, 0.5, 0.9, 0.4, 0]))
  const rolled = game(state)
  assert(rolled.phase === 'plan', 'roll should open planning')
  assert(rolled.warden.block === 5, `held die should be guard 5, was ${rolled.warden.block}`)
  assert(rolled.opponentPlan?.cards[0]?.primary === true, 'the first die is the primary action')
  assert(rolled.opponentPlan?.cards[0]?.name === 'Crush', 'a primary 11 should Crush')
  assert(rolled.opponentPlan?.cards.length === 1, 'the held die is not a second card')
  assert(rolled.log.some((line) => line.includes("warden's own guard")), 'preparation should say the guard is the warden’s')

  state = apply(state, { type: 'select-action', actionId: 4 })
  state = apply(state, { type: 'spend-die', dieId: 1000 })
  assert(game(state).players[0]?.queue.length === 0, 'Judgment should refuse a 7')
  assert(
    game(state).log.some((line) => line.includes('Judgment needs a die')),
    'the tier refusal should be logged',
  )

  state = apply(state, { type: 'select-action', actionId: 1 })
  state = apply(state, { type: 'spend-die', dieId: 1000 })
  state = apply(state, { type: 'select-action', actionId: 1 })
  state = apply(state, { type: 'spend-die', dieId: 1001 })
  assert(game(state).players[0]?.queue.length === 2, 'two strikes should queue')

  state = apply(state, { type: 'lock' })
  const locked = game(state)
  assert(locked.phase === 'confirm', 'the last lock should ask the host to confirm')
  assert(locked.players[0]?.queueLocked === true, 'the queue should be locked')
  const tampered = spendDieOn({ ...locked, activePlayerId: 1, phase: 'plan' }, 1000)
  assert(tampered.players[0]?.queue.length === 2, 'a locked queue must not accept another action')
  assert(tampered.log.at(-1)?.includes('locked') === true, 'the refusal should name the lock')

  state = apply(state, { type: 'confirm' })
  const confirmed = game(state)
  const third = confirmed.steps[2]
  assert(third?.kind === 'opponent', 'the warden acts after the acolytes')
  assert(third?.kind === 'opponent' && third.primary, 'that action is primary')

  state = apply(state, { type: 'resolve-next' })
  assert(game(state).warden.hp === 42, `first strike should poke through guard to 42, was ${game(state).warden.hp}`)
  state = apply(state, { type: 'resolve-next' })
  assert(game(state).warden.hp === 35, `second strike should reach 35, was ${game(state).warden.hp}`)
  state = apply(state, { type: 'resolve-next' })
  assert(game(state).players[0]?.hp === 19, `Crush should leave Ada at 19, was ${game(state).players[0]?.hp}`)
  state = apply(state, { type: 'resolve-next' })
  assert(game(state).phase === 'roll', 'the round should end on the roll')
  assert(game(state).round === 2, 'the next round should be 2')
  assert(game(state).warden.block === 0, 'guard fades at the end of the round')
}

function checkVictoryStopsTheWarden(): void {
  let state = apply(initialState(), { type: 'begin', names: ['Ada'] })
  state = apply(state, { type: 'skip-dialogue' })
  const base = game(state)
  const wounded: Game = {
    ...base,
    phase: 'resolve',
    stepIndex: 0,
    warden: { ...base.warden, hp: 1, block: 0 },
    players: base.players.map((player) => ({ ...player, hp: PLAYER_SAFE, block: 0 })),
    steps: [
      { kind: 'player', playerId: 1, actionId: 1, name: 'Strike', face: 4 },
      { kind: 'opponent', cardId: 101, cardName: 'Smite', face: 6, targetId: 1, primary: true, damage: 6 },
      { kind: 'end-round' },
    ],
  }
  const resolved = resolveNext(wounded, scripted([]))
  assert(resolved.result?.kind === 'victory', 'dropping the warden should win')
  assert(resolved.players[0]?.hp === PLAYER_SAFE, 'the warden should not answer after it falls')
  assert(resolved.phase === 'dialogue', 'victory speaks before the results')
}

function checkSimultaneousVictory(): void {
  let state = apply(initialState(), { type: 'begin', names: ['Ada'] })
  state = apply(state, { type: 'skip-dialogue' })
  const base = game(state)
  const reckless: Game = {
    ...base,
    phase: 'resolve',
    stepIndex: 0,
    warden: { ...base.warden, hp: 6, block: 0 },
    players: base.players.map((player) => ({ ...player, hp: RECKLESS_SELF, block: 0 })),
    steps: [
      { kind: 'player', playerId: 1, actionId: 5, name: 'Reckless', face: 9 },
      { kind: 'end-round' },
    ],
  }
  const resolved = resolveNext(reckless, scripted([]))
  assert(resolved.warden.hp === 0, 'Reckless should drop a warden at 6')
  assert(resolved.players[0]?.hp === 0, 'the cost should drop the acolyte')
  assert(resolved.result?.kind === 'victory', 'victory takes precedence when both sides fall')
  assert(resolved.result?.simultaneous === true, 'the shared fall should be marked')
  assert(9 + RECKLESS_BONUS === 17, 'the stand-in reckless bonus is part of this check')
  assert(JUDGMENT_DAMAGE === 20, 'judgment stays a fixed stand-in')
  assert(BRACE_BLOCK === 2, 'brace stays a two-block fallback')
}

function checkRetarget(): void {
  let state = apply(initialState(), { type: 'begin', names: ['Ada', 'Bo'] })
  state = apply(state, { type: 'skip-dialogue' })
  const base = game(state)
  const prepared: Game = {
    ...base,
    phase: 'resolve',
    stepIndex: 0,
    players: base.players.map((player) =>
      player.id === 1 ? { ...player, hp: 0 } : { ...player, hp: 10, block: 0 },
    ),
    steps: [
      { kind: 'opponent', cardId: 101, cardName: 'Smite', face: 4, targetId: 1, primary: true, damage: 4 },
    ],
  }
  const resolved = resolveNext(prepared, scripted([0]))
  assert(resolved.players[1]?.hp === 6, `Smite should fall back onto Bo, was ${resolved.players[1]?.hp}`)
  assert(resolved.log.some((line) => line.includes('Fallback: it retargets Bo')), 'retarget should be logged as fallback')
}

function checkDefeatPresentation(): void {
  let state = apply(initialState(), { type: 'begin', names: ['Ada'] })
  state = apply(state, { type: 'skip-dialogue' })
  const base = game(state)
  const doomed: Game = {
    ...base,
    phase: 'resolve',
    stepIndex: 0,
    warden: { ...base.warden, hp: 20, block: 0 },
    players: base.players.map((player) => ({ ...player, hp: 2, block: 0 })),
    steps: [
      { kind: 'opponent', cardId: 101, cardName: 'Smite', face: 4, targetId: 1, primary: true, damage: 4 },
    ],
  }
  const resolved = resolveNext(doomed, scripted([]))
  assert(resolved.result?.kind === 'defeat', 'a fallen party should take the defeat stand-in')
  assert(resolved.phase === 'dialogue', 'defeat still speaks first')
  const ended = apply({ screen: 'play', game: resolved }, { type: 'continue' })
  assert(ended.screen === 'play' && ended.game.phase === 'ending', 'a campaign ending is its own screen')
}

const PLAYER_SAFE = 18

function game(state: ReturnType<typeof apply>): Game {
  if (state.screen !== 'play') throw new Error('expected the encounter')
  return state.game
}

function namesOf(state: ReturnType<typeof apply>): readonly string[] {
  if (state.screen === 'roster') return state.names
  return state.game.players.map((player) => player.name)
}

function spendDieOn(current: Game, dieId: number): Game {
  const spent = apply({ screen: 'play', game: current }, { type: 'spend-die', dieId })
  return game(spent)
}

function scripted(values: readonly number[]): Rng {
  let index = 0
  return {
    next() {
      const value = values[index]
      if (value == null) throw new Error(`RNG exhausted at call ${index + 1}`)
      index += 1
      return value
    },
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message)
}
