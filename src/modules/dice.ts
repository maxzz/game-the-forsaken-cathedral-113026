import type { Rng } from './rng'

export function d6(rng: Rng): number {
  return 1 + Math.floor(rng.next() * 6)
}

export function rollFaces(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => d6(rng))
}

export function opponentDiceCount(rng: Rng): number {
  return 1 + Math.floor(rng.next() * 3)
}