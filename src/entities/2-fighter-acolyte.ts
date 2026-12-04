import { ColorMatrixFilter } from "pixi.js";
import { animation } from "../game/8-assets-images";
import { Fighter } from "./0-container-fighter";

/**
 * Duplicate acolytes are told apart by palette (handoff, section 9). The first keeps the painted
 * green cloak; the others turn it copper, teal-blue and violet.
 */
const PALETTES: readonly { hue: number; saturation: number; }[] = [
    { hue: 0, saturation: 0 },
    { hue: 28, saturation: 0.15 },
    { hue: 150, saturation: -0.05 },
    { hue: 265, saturation: 0.1 },
];

/** Rim colours for each acolyte's dice, matched to the cloak palette. */
export const ACOLYTE_DICE_TRIM: readonly number[] = [0xd6a84a, 0xc9774a, 0x9cc3c9, 0xc49ae0];

//---------------------------------------------------------------------------

/** A player character: the knight in the grey-and-green cloak. */
export class Acolyte extends Fighter {
    constructor(
        readonly playerId: number,
        readonly paletteIndex: number,
        height: number,
    ) {
        const palette = PALETTES[paletteIndex % PALETTES.length]!;
        const filters = [];
        if (palette.hue !== 0) {
            const tint = new ColorMatrixFilter();
            tint.hue(palette.hue, false);
            tint.saturate(palette.saturation, true);
            filters.push(tint);
        }
        super(
            {
                idle: animation('acolyteIdle'),
                attack: animation('acolyteAttack'),
                idleMetrics: { anchorX: 0.5, anchorY: 497 / 512, scale: 1 },
                attackMetrics: { anchorX: 0.498, anchorY: 475 / 512, scale: 472 / 450 },
                figureHeight: 472,
                footX: 287,
                impactFrame: 6,
                lunge: 110,
                facing: 1,
            },
            height,
            filters,
        );
    }
}
