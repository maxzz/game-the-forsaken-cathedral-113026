import './style.css'
import { apply, initialState } from './modules/app'
import type { AppState, Command } from './modules/types'
import { render } from './view'

const root = document.querySelector('#app')
if (!(root instanceof HTMLElement)) throw new Error('Missing #app')

void boot(root).catch((error: unknown) => {
  root.className = 'boot-error'
  root.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error)
})

async function boot(app: HTMLElement): Promise<void> {
  if (import.meta.env.DEV) {
    const { runSelfCheck } = await import('./modules/selfcheck')
    runSelfCheck()
  }
  let state: AppState = initialState()
  const syncIdle = bindIdle(app)
  const syncRoll = bindRoll(app)
  const draw = (): void => {
    app.innerHTML = render(state)
    const log = app.querySelector('.log')
    if (log) log.scrollTop = log.scrollHeight
    syncIdle()
    syncRoll()
  }
  app.addEventListener('click', (event) => {
    const source = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-command]') : null
    if (!source || source.matches(':disabled')) return
    const command = toCommand(source, readNames(app))
    if (!command) return
    state = apply(state, command)
    draw()
  })
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
    if (event.target instanceof HTMLButtonElement) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    app.querySelector<HTMLButtonElement>('button.primary:not(:disabled)')?.click()
  })
  draw()
  startParallax(app)
}

const IDLE_MS = 2000

function bindIdle(app: HTMLElement): () => void {
  let active = -1
  let startedAt = 0
  const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const living = (): HTMLElement[] => [...app.querySelectorAll<HTMLElement>('.fighter.idle:not(.is-down)')]
  const pickNext = (count: number, current: number): number => {
    if (count <= 1) return 0
    const slot = Math.floor(Math.random() * (count - 1))
    return slot >= current ? slot + 1 : slot
  }
  const sync = (): void => {
    const fighters = living()
    if (reduced() || fighters.length === 0) {
      fighters.forEach((el) => {
        el.classList.remove('is-breathing', 'is-loop')
        el.style.animationDelay = ''
      })
      active = -1
      return
    }
    if (active < 0 || active >= fighters.length) {
      active = Math.floor(Math.random() * fighters.length)
      startedAt = performance.now()
    }
    const solo = fighters.length === 1
    fighters.forEach((el, index) => {
      const on = index === active
      if (!on) {
        el.classList.remove('is-breathing', 'is-loop')
        el.style.animationDelay = ''
        return
      }
      el.classList.toggle('is-loop', solo)
      if (el.classList.contains('is-breathing')) return
      const into = (performance.now() - startedAt) % IDLE_MS
      el.style.animationDelay = into > 30 ? `${-into}ms` : ''
      el.classList.add('is-breathing')
    })
  }
  app.addEventListener('animationend', (event) => {
    if (!(event.target instanceof HTMLElement) || !event.target.isConnected) return
    if (event.animationName !== 'acolyte-idle') return
    const count = living().length
    if (count <= 1) return
    active = pickNext(count, active)
    startedAt = performance.now()
    sync()
  })
  return sync
}

/** Must match the `die-roll` duration in style.css. */
const ROLL_MS = 1330

function bindRoll(app: HTMLElement): () => void {
  const shownAt = new Map<number, number>()
  const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const sync = (): void => {
    const now = performance.now()
    for (const die of app.querySelectorAll<HTMLElement>('.die[data-id]')) {
      const id = Number(die.dataset.id)
      const first = shownAt.get(id) ?? now
      shownAt.set(id, first)
      const elapsed = now - first
      if (reduced() || elapsed >= ROLL_MS) continue
      const sprite = die.querySelector<HTMLElement>('.die-sprite')
      if (sprite && elapsed > 30) sprite.style.animationDelay = `${-elapsed}ms`
      die.classList.add('is-rolling')
    }
  }
  app.addEventListener('animationend', (event) => {
    if (!(event.target instanceof HTMLElement) || event.animationName !== 'die-roll') return
    event.target.closest('.die')?.classList.remove('is-rolling')
  })
  return sync
}

function startParallax(app: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  let sway = 0
  let shown = 0
  let pointer: number | null = null
  let scene: HTMLElement | null = null
  const readScene = (): HTMLElement | null => {
    if (scene?.isConnected) return scene
    const next = app.querySelector('.scene')
    scene = next instanceof HTMLElement ? next : null
    return scene
  }
  app.addEventListener('pointermove', (event) => {
    const stage = app.querySelector('.stage')
    if (!(stage instanceof HTMLElement)) return
    const box = stage.getBoundingClientRect()
    if (box.width <= 0) return
    const across = (event.clientX - box.left) / box.width
    pointer = Math.max(-1, Math.min(1, (across - 0.5) * 2))
  })
  app.addEventListener('pointerleave', () => {
    pointer = null
  })
  const step = (now: number): void => {
    const idle = Math.sin(now / 900) * 0.72
    const target = pointer === null ? idle : pointer
    sway += (target - sway) * 0.14
    const current = readScene()
    if (current && Math.abs(sway - shown) > 0.004) {
      shown = sway
      current.style.setProperty('--sway', String(sway))
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function readNames(app: HTMLElement): string[] {
  return [...app.querySelectorAll<HTMLInputElement>('input.name-input')].map((input) => input.value)
}

function toCommand(source: HTMLElement, names: readonly string[]): Command | null {
  const command = source.dataset.command
  const id = Number(source.dataset.id)
  const index = Number(source.dataset.index)
  const dir: -1 | 1 = Number(source.dataset.dir) < 0 ? -1 : 1
  switch (command) {
    case 'add-player':
      return { type: 'add-player', names }
    case 'remove-player':
      return { type: 'remove-player', names, index }
    case 'move-roster':
      return { type: 'move-roster', names, index, dir }
    case 'begin':
      return { type: 'begin', names }
    case 'roll':
      return { type: 'roll' }
    case 'select-action':
      return { type: 'select-action', actionId: id }
    case 'spend-die':
      return { type: 'spend-die', dieId: id }
    case 'move-queue':
      return { type: 'move-queue', index, dir }
    case 'lock':
      return { type: 'lock' }
    case 'move-turn':
      return { type: 'move-turn', index, dir }
    case 'confirm':
      return { type: 'confirm' }
    case 'resolve-next':
      return { type: 'resolve-next' }
    case 'resolve-round':
      return { type: 'resolve-round' }
    case 'continue':
      return { type: 'continue' }
    case 'skip-dialogue':
      return { type: 'skip-dialogue' }
    case 'new-campaign':
      return { type: 'new-campaign' }
    default:
      return null
  }
}
