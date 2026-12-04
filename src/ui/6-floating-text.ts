import { gsap } from "gsap";
import { type Container } from "pixi.js";
import { SHADOW, displayStyle, label } from "../game/theme";

export interface FloatOptions {
    readonly size?: number;
    readonly delay?: number;
    readonly rise?: number;
    readonly drift?: number;
}

//---------------------------------------------------------------------------

/** A number or word that pops above a fighter and drifts up as it fades. */
export function floatText(layer: Container, x: number, y: number, text: string, color: number, options: FloatOptions = {}): void {
    const size = options.size ?? 52;
    const item = label(
        text,
        displayStyle(size, {
            fill: color,
            stroke: { color: 0x0b0710, width: Math.max(4, size * 0.12), join: 'round' },
            dropShadow: { ...SHADOW, blur: 10, distance: 4 },
        }),
        0.5,
        0.5,
    );
    item.position.set(x, y);
    item.scale.set(0.3);
    item.alpha = 0;
    layer.addChild(item);
    const delay = options.delay ?? 0;
    const timeline = gsap.timeline({ delay, onComplete: () => item.destroy() });
    timeline
        .to(item, { alpha: 1, duration: 0.12 })
        .to(item.scale, { x: 1.15, y: 1.15, duration: 0.18, ease: 'back.out(3)' }, 0)
        .to(item.scale, { x: 1, y: 1, duration: 0.2 }, 0.18)
        .to(item, { y: y - (options.rise ?? 110), x: x + (options.drift ?? 0), duration: 1.25, ease: 'power2.out' }, 0)
        .to(item, { alpha: 0, duration: 0.4 }, 0.95);
}
