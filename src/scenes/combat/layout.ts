/** Shared measurements of the combat screen, in 1920×1080 design pixels. */
export const GROUND_Y = 812;
export const DOCK_TOP = 826;
export const DOCK_HEIGHT = 1080 - DOCK_TOP;
export const ACOLYTE_HEIGHT = 390;
export const WARDEN_HEIGHT = 470;
export const WARDEN_X = 1530;

export function acolyteSpacing(count: number): number {
    return count >= 4 ? 165 : count === 3 ? 190 : 210;
}

/** Acolytes stand on the left (the handoff's right-left placement), spaced by how many there are. */
export function acolyteX(index: number, count: number): number {
    const centre = count >= 4 ? 480 : 430;
    return centre + (index - (count - 1) / 2) * acolyteSpacing(count);
}

/** Plates sit side by side above the heads, so each one is as wide as its fighter's slot allows. */
export function acolytePlateWidth(count: number): number {
    return Math.min(196, acolyteSpacing(count) - 8);
}
