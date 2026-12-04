import { Container, Sprite } from "pixi.js";
import { glowTexture } from "../ui/7-soft-textures";

//---------------------------------------------------------------------------

/**
 * Light for the candelabra painted into the near layer: a warm halo and three flames that
 * flicker independently. Positions are the flame tips in the parent's space.
 */
export class Candelabra extends Container {
    private time = Math.random() * 100;
    private readonly halo: Sprite;
    private readonly flames: { sprite: Sprite; phase: number; base: number; }[] = [];

    constructor(flameTips: readonly { x: number; y: number; }[], size: number) {
        super();
        const centre = flameTips.reduce((sum, tip) => ({ x: sum.x + tip.x / flameTips.length, y: sum.y + tip.y / flameTips.length }), { x: 0, y: 0 });
        this.halo = new Sprite(glowTexture());
        this.halo.anchor.set(0.5);
        this.halo.position.set(centre.x, centre.y + size * 0.4);
        this.halo.setSize(size * 7);
        this.halo.tint = 0xff9a45;
        this.halo.alpha = 0.32;
        this.halo.blendMode = 'add';
        this.addChild(this.halo);
        for (const tip of flameTips) {
            const sprite = new Sprite(glowTexture());
            sprite.anchor.set(0.5, 0.6);
            sprite.position.set(tip.x, tip.y);
            sprite.tint = 0xffc070;
            sprite.blendMode = 'add';
            const base = size * 1.1;
            sprite.setSize(base * 0.7, base);
            this.addChild(sprite);
            this.flames.push({ sprite, phase: Math.random() * 10, base });
        }
    }

    tick(seconds: number): void {
        this.time += seconds;
        const t = this.time;
        let total = 0;
        for (const flame of this.flames) {
            const flicker = 0.82 + 0.12 * Math.sin(t * 13 + flame.phase) + 0.08 * Math.sin(t * 29 + flame.phase * 2.3);
            flame.sprite.setSize(flame.base * 0.7 * flicker, flame.base * (0.9 + 0.25 * flicker));
            flame.sprite.alpha = 0.75 + 0.25 * flicker;
            total += flicker;
        }
        this.halo.alpha = 0.22 + 0.12 * (total / Math.max(1, this.flames.length));
    }
}
