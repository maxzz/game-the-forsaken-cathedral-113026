import { type Player } from "./9-types";

export function sanitizeName(raw: string, index: number): string {
    const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 24);
    return cleaned.length > 0 ? cleaned : `Acolyte ${index + 1}`;
}

export function normalizeRoster(names: readonly string[]): string[] {
    const trimmed = names.slice(0, 4).map((name, index) => sanitizeName(name, index));
    return trimmed.length > 0 ? trimmed : ['Acolyte 1'];
}

export function moveName(names: readonly string[], index: number, dir: -1 | 1): string[] {
    const next = index + dir;
    if (index < 0 || next < 0 || index >= names.length || next >= names.length) return [...names];
    const copy = [...names];
    const [name] = copy.splice(index, 1);
    if (name == null) return [...names];
    copy.splice(next, 0, name);
    return copy;
}

export function createPlayers(names: readonly string[], maxHp: number): Player[] {
    return names.map((name, index) => ({
        id: index + 1,
        name,
        isHost: index === 0,
        hp: maxHp,
        maxHp,
        block: 0,
        dice: [],
        queue: [],
        queueLocked: false,
    }));
}
