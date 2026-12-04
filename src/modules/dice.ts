import { type Rng } from "./u-rng";

export function d12(rng: Rng): number {
    return 1 + Math.floor(rng.next() * 12);
}

export function rollFaces(rng: Rng, count: number): number[] {
    return Array.from({ length: count }, () => d12(rng));
}

export function opponentDiceCount(rng: Rng): number {
    return 1 + Math.floor(rng.next() * 3);
}
