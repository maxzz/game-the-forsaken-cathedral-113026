import { Container, Sprite } from "pixi.js";
import { glowTexture } from "../ui/7-soft-textures";

interface Mote {
    readonly sprite: Sprite;
    readonly speed: number;
    readonly sway: number;
    readonly phase: number;
    readonly twinkle: number;
    readonly baseAlpha: number;
}

//---------------------------------------------------------------------------

/** Dust drifting through the moonlight. */
export class DustMotes extends Container {
    private time = 0;
    private readonly motes: Mote[] = [];

    constructor(
        private readonly area: { x: number; y: number; width: number; height: number; },
        count: number,
        tint = 0xd8e0ff,
    ) {
        super();
        for (let index = 0; index < count; index += 1) {
            const sprite = new Sprite(glowTexture());
            sprite.anchor.set(0.5);
            const size = 4 + Math.random() * 9;
            sprite.setSize(size);
            sprite.tint = Math.random() < 0.2 ? 0xffe2a8 : tint;
            sprite.blendMode = 'add';
            sprite.position.set(area.x + Math.random() * area.width, area.y + Math.random() * area.height);
            this.addChild(sprite);
            this.motes.push({
                sprite,
                speed: 6 + Math.random() * 14,
                sway: 10 + Math.random() * 24,
                phase: Math.random() * Math.PI * 2,
                twinkle: 0.6 + Math.random() * 1.6,
                baseAlpha: 0.25 + Math.random() * 0.5,
            });
        }
    }

    tick(seconds: number): void {
        this.time += seconds;
        const { x, y, width, height } = this.area;
        for (const mote of this.motes) {
            const sprite = mote.sprite;
            sprite.y -= mote.speed * seconds;
            sprite.x += Math.sin(this.time * 0.4 + mote.phase) * mote.sway * seconds;
            if (sprite.y < y) {
                sprite.y = y + height;
                sprite.x = x + Math.random() * width;
            }
            sprite.alpha = mote.baseAlpha * (0.55 + 0.45 * Math.sin(this.time * mote.twinkle + mote.phase));
        }
    }
}
