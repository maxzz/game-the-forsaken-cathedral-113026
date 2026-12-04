import { Text, type TextStyleOptions } from "pixi.js";

//---------------------------------------------------------------------------

/** Pixel density for new text, kept in step with how large the stage is drawn. */
let textResolution = 2;

export function setTextResolution(value: number): void {
    textResolution = Math.max(1, Math.min(4, value));
}

export function currentTextResolution(): number {
    return textResolution;
}

//---------------------------------------------------------------------------

export function displayStyle(size: number, overrides: TextStyleOptions = {}): TextStyleOptions {
    return {
        fontFamily: FONTS.display,
        fontSize: size,
        fontWeight: '700',
        fill: COLORS.ink,
        letterSpacing: size * 0.04,
        ...overrides,
    };
}

export function uiStyle(size: number, overrides: TextStyleOptions = {}): TextStyleOptions {
    return {
        fontFamily: FONTS.ui,
        fontSize: size,
        fontWeight: '400',
        fill: COLORS.muted,
        lineHeight: size * 1.4,
        ...overrides,
    };
}

//---------------------------------------------------------------------------

export function label(text: string, style: TextStyleOptions, anchorX = 0, anchorY = 0): Text {
    const result = new Text({ text, style, resolution: textResolution });
    result.anchor.set(anchorX, anchorY);
    return result;
}

//---------------------------------------------------------------------------

export const COLORS = {
    ink: 0xf3ead8,
    muted: 0xcbbfa8,
    faint: 0x8f8574,
    gold: 0xd7c08a,
    goldBright: 0xf6e2a6,
    goldDeep: 0x6d5424,
    night: 0x06070b,
    panel: 0x0d1019,
    blood: 0xd0524a,
    bloodDeep: 0x5a1a1a,
    foe: 0x9a8fe0,
    heal: 0xa6e89a,
    guard: 0x9cc8ff,
    ember: 0xff7a3d,
    holy: 0xfff1c4,
} as const;

export const FONTS = {
    display: 'Cinzel, Palatino, "Palatino Linotype", serif',
    ui: 'Outfit, "Segoe UI", sans-serif',
} as const;

export const SHADOW = { color: 0x000000, alpha: 0.75, blur: 6, distance: 2, angle: Math.PI / 2 } as const;
