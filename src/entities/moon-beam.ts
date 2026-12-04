import { Container, FillGradient, Graphics } from "pixi.js";
import { COLORS } from "../game/theme";

//---------------------------------------------------------------------------

/** The shaft of moonlight from the broken rose window, breathing slowly. */
export class MoonBeam extends Container {
    private time = Math.random() * 10;
    private readonly shaft = new Graphics();
    private readonly core = new Graphics();

    /** `top` is the window in the parent's space; the beam falls down and to the left. */
    constructor(topX: number, topY: number, length: number) {
        super();
        const fade = (alpha: number): FillGradient =>
            new FillGradient({
                type: 'linear',
                start: { x: 0, y: 0 },
                end: { x: 0, y: 1 },
                colorStops: [
                    { offset: 0, color: `rgba(205, 215, 255, ${alpha})` },
                    { offset: 0.7, color: `rgba(205, 215, 255, ${alpha * 0.35})` },
                    { offset: 1, color: 'rgba(205, 215, 255, 0)' },
                ],
                textureSpace: 'local',
            });
        const drop = length;
        const slant = length * 0.38;
        this.shaft
            .poly([topX - 70, topY, topX + 70, topY, topX - slant + 260, topY + drop, topX - slant - 260, topY + drop])
            .fill(fade(0.16));
        this.core
            .poly([topX - 26, topY, topX + 26, topY, topX - slant + 110, topY + drop, topX - slant - 110, topY + drop])
            .fill(fade(0.14));
        this.shaft.blendMode = 'add';
        this.core.blendMode = 'add';
        this.core.tint = COLORS.holy;
        this.addChild(this.shaft, this.core);
    }

    tick(seconds: number): void {
        this.time += seconds;
        this.shaft.alpha = 0.75 + Math.sin(this.time * 0.6) * 0.18;
        this.core.alpha = 0.7 + Math.sin(this.time * 0.9 + 1.3) * 0.25;
    }
}
