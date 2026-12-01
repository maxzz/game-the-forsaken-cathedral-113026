import cardUrl from '../assets/ui/action_card_frame.png'
import bannerUrl from '../assets/ui/dialogue_banner.png'
import dieUrl from '../assets/ui/die_limestone.png'
import wardenUrl from '../assets/characters/opponent_warden.png'
import playerUrl from '../assets/characters/player_acolyte.png'
import locationUrl from '../assets/environment/location_cathedral.png'
import farUrl from '../assets/environment/parallax_far.png'
import midUrl from '../assets/environment/parallax_mid.png'
import nearUrl from '../assets/environment/parallax_near.png'
import { PHASE_CAPTION, PLAYER_ACTIONS } from './modules/config'
import { buildSteps, describeStep } from './modules/combat'
import { dialogueLines } from './modules/encounter'
import { activePlayer, playerById } from './modules/state'
import type { AppState, Game, Player, Step } from './modules/types'

const PALETTES = [
  'none',
  'hue-rotate(28deg) saturate(1.15)',
  'hue-rotate(150deg) saturate(0.95)',
  'hue-rotate(265deg) saturate(1.1)',
]

export function render(state: AppState): string {
  if (state.screen === 'roster') return renderRoster(state.names)
  if (state.game.phase === 'ending') return renderEnding(state.game)
  return renderPlay(state.game)
}

function renderRoster(names: readonly string[]): string {
  const rows = names
    .map((name, index) => {
      const up = index === 0 ? 'disabled' : ''
      const down = index === names.length - 1 ? 'disabled' : ''
      const remove = names.length === 1 ? 'disabled' : ''
      return `<div class="roster-row">
        <span class="role">${index === 0 ? 'Host' : 'Acolyte'}</span>
        <input class="name-input" value="${esc(name)}" maxlength="24" spellcheck="false" aria-label="Name ${index + 1}" />
        <button type="button" data-command="move-roster" data-index="${index}" data-dir="-1" aria-label="Move up" ${up}>↑</button>
        <button type="button" data-command="move-roster" data-index="${index}" data-dir="1" aria-label="Move down" ${down}>↓</button>
        <button type="button" data-command="remove-player" data-index="${index}" ${remove}>Remove</button>
      </div>`
    })
    .join('')
  const add = names.length >= 4 ? 'disabled' : ''
  return `<div class="stage roster">
    <img class="location" src="${locationUrl}" alt="" />
    <section class="roster-panel">
      <p class="eyebrow">Working title · local prototype</p>
      <h1>The Forsaken Cathedral</h1>
      <p class="lede">One screen, one to four acolytes, one nave. The first name is the host. The roster locks when the encounter begins.</p>
      <div class="roster-list">${rows}</div>
      <div class="roster-actions">
        <button type="button" data-command="add-player" ${add}>Add acolyte</button>
        <button type="button" class="primary" data-command="begin">Begin encounter</button>
      </div>
      <details>
        <summary>Rules this fight is testing</summary>
        <ul>
          <li>The host is the first registered acolyte, and confirms turn order every round.</li>
          <li>A locked queue stays locked. Unspent player dice are lost.</li>
          <li>The warden prepares in the open. Its first die is the primary action.</li>
          <li>A held die becomes the warden’s own guard.</li>
          <li>Invalidated blows fall back: Brace for an acolyte, a new target for the warden.</li>
          <li>The nave is won when the warden falls. If both sides fall together, victory holds.</li>
          <li>Defeat was left open in the design. Here, a fallen party ends the campaign.</li>
        </ul>
      </details>
    </section>
  </div>`
}

function renderPlay(game: Game): string {
  return `<div class="stage play">
    <header class="bar">
      <div>
        <p class="eyebrow">Round ${game.round} · Host ${esc(hostName(game))}</p>
        <h1>The Forsaken Cathedral</h1>
      </div>
      <p class="phase">${esc(PHASE_CAPTION[game.phase])}</p>
    </header>
    <div class="scene">
      <img class="layer far" src="${farUrl}" alt="" />
      <img class="layer mid" src="${midUrl}" alt="" />
      ${renderFighters(game)}
      <img class="layer near" src="${nearUrl}" alt="" />
      ${renderLog(game)}
      ${renderPrep(game)}
      ${renderDialogue(game)}
      ${game.phase === 'results' ? renderResults(game) : ''}
    </div>
    ${renderDock(game)}
  </div>`
}

function renderFighters(game: Game): string {
  const livingCount = game.players.filter((player) => player.hp > 0).length
  const players = game.players
    .map((player, index) => {
      const left = 1 + index * (game.players.length > 2 ? 12 : 9)
      const height = livingCount > 2 ? 38 : 46
      const active = player.id === game.activePlayerId
      const hit = game.lastHitId === player.id ? 'is-hit' : ''
      return `<div class="sprite-wrap ${active ? 'active' : ''} ${hit}" style="left:${left}%;height:${height}%">
        <img class="fighter" src="${playerUrl}" alt="" style="filter:${fighterFilter(index, player.hp <= 0)}" />
        ${renderPlate(player.name, player.hp, player.maxHp, player.block, false)}
      </div>`
    })
    .join('')
  const wardenHit = game.lastHitId === game.warden.id ? 'is-hit' : ''
  return `<div class="fighters">${players}
    <div class="sprite-wrap warden ${wardenHit}">
      <img class="fighter" src="${wardenUrl}" alt="" style="filter:${fighterFilter(-1, game.warden.hp <= 0)}" />
      ${renderPlate(game.warden.name, game.warden.hp, game.warden.maxHp, game.warden.block, true)}
    </div>
  </div>`
}

function renderPlate(name: string, hp: number, maxHp: number, block: number, warden: boolean): string {
  const width = maxHp <= 0 ? 0 : Math.max(0, Math.min(100, (hp / maxHp) * 100))
  const guard = block > 0 ? `<small>Guard ${block}</small>` : ''
  return `<div class="plate">
    <b>${esc(name)}</b>
    <div class="hp ${warden ? 'foe' : ''}"><span style="width:${width}%"></span></div>
    <small>${hp}/${maxHp}</small>
    ${guard}
  </div>`
}

function renderLog(game: Game): string {
  if (game.log.length === 0 || game.phase === 'dialogue' || game.phase === 'results') return ''
  const lines = game.log.map((line) => `<li>${esc(line)}</li>`).join('')
  return `<ol class="log" aria-live="polite">${lines}</ol>`
}

function renderPrep(game: Game): string {
  const plan = game.opponentPlan
  if (!plan || game.phase === 'dialogue' || game.phase === 'results') return ''
  const dice = plan.faces
    .map((face, index) => {
      const mark = index === 0 ? 'primary' : index === plan.faces.length - 1 && plan.unused != null ? 'held' : ''
      return `<span class="pip ${mark}">${face}</span>`
    })
    .join('')
  const cards = plan.cards
    .map((card) => {
      const target = game.players.find((player) => player.id === card.targetId)
      return `<li>${card.primary ? 'Primary' : 'Follow-up'}: ${esc(card.name)} ${card.damage} at ${esc(target?.name ?? 'nobody')}</li>`
    })
    .join('')
  const held =
    plan.unused == null ? '' : `<li>Held die ${plan.unused} is the warden’s guard.</li>`
  return `<aside class="prep">
    <h2>Preparation</h2>
    <div class="pips" aria-label="Warden dice">${dice}</div>
    <ul>${cards}${held}</ul>
  </aside>`
}

function renderDock(game: Game): string {
  if (game.phase === 'dialogue' || game.phase === 'results') return ''
  if (game.phase === 'roll') {
    return `<footer class="dock single">
      <button type="button" class="primary" data-command="roll">Roll the dice</button>
    </footer>`
  }
  if (game.phase === 'confirm') return renderConfirm(game)
  if (game.phase === 'resolve') return renderResolve(game)
  return renderPlan(game)
}

function renderPlan(game: Game): string {
  const player = activePlayer(game)
  if (!player) {
    return `<footer class="dock single"><p>Nobody is left to plan.</p></footer>`
  }
  const interactive = game.phase === 'plan' && !player.queueLocked
  return `<footer class="dock">
    <section>
      <h2>${esc(player.name)}${player.isHost ? ' · host' : ''}</h2>
      <p class="hint">Card, then a die.</p>
      <div class="dice">${renderDice(player, interactive)}</div>
    </section>
    <section>
      <h2>Actions</h2>
      <div class="cards">${renderCards(game)}</div>
    </section>
    <section>
      <h2>Queue</h2>
      ${renderQueue(player, interactive)}
      <button type="button" class="primary" data-command="lock">Lock queue</button>
    </section>
  </footer>`
}

function renderDice(player: Player, interactive: boolean): string {
  if (player.dice.length === 0) return '<p class="hint">No dice yet.</p>'
  return player.dice
    .map((die) => {
      const disabled = !interactive || die.spent ? 'disabled' : ''
      return `<button type="button" class="die ${die.spent ? 'spent' : ''}" data-command="spend-die" data-id="${die.id}" aria-label="Die showing ${die.face}" ${disabled}>
        <img src="${dieUrl}" alt="" />
        <span>${die.face}</span>
      </button>`
    })
    .join('')
}

function renderCards(game: Game): string {
  return PLAYER_ACTIONS.map((action) => {
    const selected = game.pendingActionId === action.id ? 'selected' : ''
    return `<button type="button" class="card ${selected}" data-command="select-action" data-id="${action.id}">
      <img src="${cardUrl}" alt="" />
      <span class="copy">
        <strong>${esc(action.name)}</strong>
        <em>Tier ${action.tier}</em>
        <small>${esc(action.summary)}</small>
      </span>
    </button>`
  }).join('')
}

function renderQueue(player: Player, interactive: boolean): string {
  if (player.queue.length === 0) return '<p class="hint">Nothing queued.</p>'
  return `<ol class="queue">${player.queue
    .map((action, index) => {
      const up = !interactive || index === 0 ? 'disabled' : ''
      const down = !interactive || index === player.queue.length - 1 ? 'disabled' : ''
      return `<li>
        <span>${esc(action.name)} · ${action.face}</span>
        <button type="button" data-command="move-queue" data-index="${index}" data-dir="-1" aria-label="Move ${esc(action.name)} up" ${up}>↑</button>
        <button type="button" data-command="move-queue" data-index="${index}" data-dir="1" aria-label="Move ${esc(action.name)} down" ${down}>↓</button>
      </li>`
    })
    .join('')}</ol>`
}

function renderConfirm(game: Game): string {
  const rows = game.turnOrder
    .map((id, index) => {
      const player = playerById(game, id)
      const actions = player.queue.map((action) => `${action.name} ${action.face}`).join(', ') || 'no actions'
      const up = index === 0 ? 'disabled' : ''
      const down = index === game.turnOrder.length - 1 ? 'disabled' : ''
      return `<li>
        <span><b>${esc(player.name)}</b> · ${esc(actions)}</span>
        <button type="button" data-command="move-turn" data-index="${index}" data-dir="-1" aria-label="Move ${esc(player.name)} earlier" ${up}>↑</button>
        <button type="button" data-command="move-turn" data-index="${index}" data-dir="1" aria-label="Move ${esc(player.name)} later" ${down}>↓</button>
      </li>`
    })
    .join('')
  return `<footer class="dock confirm">
    <section>
      <h2>Turn order</h2>
      <ol class="queue">${rows}</ol>
    </section>
    <section>
      <h2>If confirmed</h2>
      ${renderStepList(game, buildSteps(game), -1)}
    </section>
    <section class="confirm-action">
      <p class="hint">${esc(hostName(game))} confirms this round.</p>
      <button type="button" class="primary" data-command="confirm">Confirm turn order</button>
    </section>
  </footer>`
}

function renderResolve(game: Game): string {
  const upcoming = game.steps[game.stepIndex]
  const label = upcoming ? describeStep(game, upcoming) : 'Nothing left'
  return `<footer class="dock confirm">
    <section>
      <h2>Resolution</h2>
      ${renderStepList(game, game.steps, game.stepIndex)}
    </section>
    <section class="confirm-action">
      <p class="hint">Next: ${esc(label)}</p>
      <button type="button" class="primary" data-command="resolve-next">Resolve next action</button>
      <button type="button" data-command="resolve-round">Resolve the round</button>
    </section>
  </footer>`
}

function renderStepList(game: Game, steps: readonly Step[], current: number): string {
  return `<ol class="queue steps">${steps
    .map((step, index) => {
      const mark = index === current ? 'current' : index < current ? 'done' : ''
      return `<li class="${mark}">${esc(describeStep(game, step))}</li>`
    })
    .join('')}</ol>`
}

function renderDialogue(game: Game): string {
  if (game.phase !== 'dialogue') return ''
  const lines = dialogueLines(game)
  const line = lines[game.dialogueIndex] ?? ''
  return `<div class="dialogue">
    <div class="banner">
      <img src="${bannerUrl}" alt="" />
      <div class="banner-copy">
        <p class="count">${game.dialogueIndex + 1} / ${lines.length}</p>
        <p class="line">${esc(line)}</p>
        <div class="row">
          <button type="button" class="primary" data-command="continue">Continue</button>
          <button type="button" data-command="skip-dialogue">Host skips</button>
        </div>
      </div>
    </div>
  </div>`
}

function renderResults(game: Game): string {
  const result = game.result
  const title = result?.simultaneous ? 'Victory, by a shared fall' : 'The nave is held'
  return `<div class="results">
    <div class="results-card">
      <img src="${cardUrl}" alt="" />
      <div class="results-copy">
        <h2>${title}</h2>
        <p>Round ${result?.rounds ?? game.round}. The warden is at ${game.warden.hp}.</p>
        <ul>${game.players.map((player) => `<li>${esc(player.name)} · ${player.hp}/${player.maxHp}</li>`).join('')}</ul>
        ${result?.simultaneous ? '<p>Both sides fell. Victory takes precedence.</p>' : ''}
        <button type="button" class="primary" data-command="new-campaign">New campaign</button>
      </div>
    </div>
  </div>`
}

function renderEnding(game: Game): string {
  return `<div class="stage ending">
    <img class="location" src="${locationUrl}" alt="" />
    <section class="ending-panel">
      <p class="eyebrow">Campaign ending</p>
      <h1>The nave keeps its dead</h1>
      <p class="lede">Defeat was left undecided in the design. This prototype ends the campaign when every acolyte has fallen, and gives that ending its own screen.</p>
      <ul>${game.players.map((player) => `<li>${esc(player.name)} fell at round ${game.result?.rounds ?? game.round}.</li>`).join('')}</ul>
      <p>The warden still stands at ${game.warden.hp}.</p>
      <button type="button" class="primary" data-command="new-campaign">Begin another campaign</button>
    </section>
  </div>`
}

function fighterFilter(index: number, down: boolean): string {
  const parts = ['drop-shadow(0 16px 10px rgba(0,0,0,.45))']
  const palette = PALETTES[index]
  if (palette && palette !== 'none') parts.push(palette)
  if (down) parts.push('grayscale(0.9) brightness(0.55)')
  return parts.join(' ')
}

function hostName(game: Game): string {
  return game.players.find((player) => player.isHost)?.name ?? 'Host'
}

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
