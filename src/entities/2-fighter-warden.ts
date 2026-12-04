import { animation } from "../game/8-assets-images";
import { Fighter } from "./0-container-fighter";

/** Rim colour of the warden's obsidian dice. */
export const WARDEN_DICE_TRIM = 0xaeb4cc;

//---------------------------------------------------------------------------

/** The opponent: the armoured warden of the nave with the stone halo and halberd. */
export class Warden extends Fighter {
    constructor(height: number) {
        super(
            {
                idle: animation('wardenIdle'),
                attack: animation('wardenAttack'),
                idleMetrics: { anchorX: 0.57, anchorY: 486 / 512, scale: 1 },
                attackMetrics: { anchorX: 0.6, anchorY: 487 / 512, scale: 0.97 },
                figureHeight: 466,
                footX: 254,
                impactFrame: 7,
                lunge: 150,
                facing: -1,
            },
            height,
        );
    }
}
