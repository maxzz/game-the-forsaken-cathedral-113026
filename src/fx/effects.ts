import { gsap } from "gsap";
import { Container, FillGradient, Graphics, Sprite } from "pixi.js";
import { reducedMotion } from "../game/motion";
import { COLORS } from "../game/theme";
import { glowTexture } from "../ui/7-soft-textures";

function particle(layer: Container, x: number, y: number, size: number, tint: number): Sprite {
    const sprite = new Sprite(glowTexture());
    sprite.anchor.set(0.5);
    sprite.position.set(x, y);
    sprite.setSize(size);
    sprite.tint = tint;
    sprite.blendMode = 'add';
    layer.addChild(sprite);
    return sprite;
}

//---------------------------------------------------------------------------

/** A burst of sparks where a blade meets armour. */
export function sparks(layer: Container, x: number, y: number, tint: number = COLORS.goldBright, count = 22, power = 1): void {
    const flash = particle(layer, x, y, 220 * power, tint);
    flash.alpha = 0.9;
    gsap.to(flash, { alpha: 0, duration: 0.35, onComplete: () => flash.destroy() });
    gsap.to(flash.scale, { x: flash.scale.x * 1.6, y: flash.scale.y * 1.6, duration: 0.35 });
    if (reducedMotion()) return;
    for (let index = 0; index < count; index += 1) {
        const spark = particle(layer, x, y, 10 + Math.random() * 16, Math.random() < 0.3 ? 0xffffff : tint);
        const angle = Math.random() * Math.PI * 2;
        const distance = (60 + Math.random() * 170) * power;
        gsap.to(spark, {
            x: x + Math.cos(angle) * distance,
            y: y + Math.sin(angle) * distance * 0.7 + 40,
            alpha: 0,
            duration: 0.45 + Math.random() * 0.4,
            ease: 'power3.out',
            onComplete: () => spark.destroy(),
        });
    }
}

//---------------------------------------------------------------------------

/** The bright crescent left by a sword or halberd swing. */
export function slashArc(layer: Container, x: number, y: number, facing: 1 | -1, tint = 0xe8eeff, scale = 1): void {
    const arc = new Graphics();
    const radius = 120 * scale;
    for (let band = 0; band < 6; band += 1) {
        arc.arc(0, 0, radius - band * 5, -1.1, 1.0).stroke({ width: 16 - band * 2.4, color: tint, alpha: 0.18 + band * 0.12, cap: 'round' });
    }
    arc.position.set(x, y);
    arc.scale.set(facing, 1);
    arc.rotation = facing * -0.35;
    arc.blendMode = 'add';
    layer.addChild(arc);
    gsap
        .timeline({ onComplete: () => arc.destroy() })
        .fromTo(arc, { alpha: 0, rotation: facing * -0.9 }, { alpha: 1, rotation: facing * 0.1, duration: 0.14, ease: 'power2.out' })
        .to(arc, { alpha: 0, duration: 0.3 });
}

/** Judgment: a column of light falls from the rose window onto the target. */
export function holyBeam(layer: Container, x: number, groundY: number): Promise<void> {
    return new Promise((resolve) => {
        const beam = new Graphics()
            .rect(-90, 0, 180, groundY)
            .fill(
                new FillGradient({
                    type: 'linear',
                    start: { x: 0, y: 0 },
                    end: { x: 1, y: 0 },
                    colorStops: [
                        { offset: 0, color: 'rgba(255,240,200,0)' },
                        { offset: 0.5, color: 'rgba(255,248,220,1)' },
                        { offset: 1, color: 'rgba(255,240,200,0)' },
                    ],
                    textureSpace: 'local',
                }),
            );
        beam.position.set(x, 0);
        beam.blendMode = 'add';
        beam.scale.x = 0.05;
        beam.alpha = 0;
        layer.addChild(beam);
        const pool = particle(layer, x, groundY - 30, 520, COLORS.holy);
        pool.alpha = 0;
        pool.scale.y *= 0.35;
        gsap
            .timeline({
                onComplete: () => {
                    beam.destroy();
                    pool.destroy();
                    resolve();
                },
            })
            .to(beam, { alpha: 0.95, duration: 0.18 })
            .to(beam.scale, { x: 1, duration: 0.25, ease: 'power3.out' }, 0)
            .to(pool, { alpha: 0.9, duration: 0.25 }, 0.1)
            .call(() => sparks(layer, x, groundY - 200, COLORS.holy, 30, 1.3), [], 0.25)
            .to(beam.scale, { x: 0.25, duration: 0.5, ease: 'power2.in' }, 0.6)
            .to([beam, pool], { alpha: 0, duration: 0.45 }, 0.65);
    });
}

/** Reckless: the blade bursts into crimson flame. */
export function flameBurst(layer: Container, x: number, y: number): void {
    const core = particle(layer, x, y, 260, COLORS.ember);
    gsap.to(core, { alpha: 0, duration: 0.6, onComplete: () => core.destroy() });
    if (reducedMotion()) return;
    for (let index = 0; index < 30; index += 1) {
        const ember = particle(layer, x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 60, 18 + Math.random() * 26, Math.random() < 0.5 ? 0xff5a2a : 0xffb347);
        gsap.to(ember, {
            x: ember.x + (Math.random() - 0.5) * 160,
            y: ember.y - 80 - Math.random() * 160,
            alpha: 0,
            duration: 0.7 + Math.random() * 0.6,
            ease: 'power2.out',
            onComplete: () => ember.destroy(),
        });
    }
}

/** Hymn: golden motes rise around the singer. */
export function healMotes(layer: Container, x: number, footY: number, height: number): void {
    const glow = particle(layer, x, footY - height * 0.45, height * 1.3, 0xffe6a0);
    glow.alpha = 0;
    gsap
        .timeline({ onComplete: () => glow.destroy() })
        .to(glow, { alpha: 0.55, duration: 0.3 })
        .to(glow, { alpha: 0, duration: 0.8 });
    const count = reducedMotion() ? 0 : 26;
    for (let index = 0; index < count; index += 1) {
        const mote = particle(layer, x + (Math.random() - 0.5) * height * 0.5, footY - Math.random() * 40, 10 + Math.random() * 14, Math.random() < 0.5 ? COLORS.heal : 0xfff0b0);
        mote.alpha = 0;
        gsap
            .timeline({ delay: Math.random() * 0.4, onComplete: () => mote.destroy() })
            .to(mote, { alpha: 1, duration: 0.15 })
            .to(mote, { y: mote.y - height * (0.6 + Math.random() * 0.5), x: mote.x + (Math.random() - 0.5) * 40, alpha: 0, duration: 1.1, ease: 'sine.out' }, 0);
    }
}

//---------------------------------------------------------------------------

/** Guard and Brace: a ward of light rings the fighter. */
export function wardFlash(layer: Container, x: number, y: number, radius: number): void {
    const ring = new Graphics();
    ring.ellipse(0, 0, radius, radius * 1.25).stroke({ width: 6, color: COLORS.guard, alpha: 0.9 });
    ring.ellipse(0, 0, radius * 0.92, radius * 1.15).fill({ color: COLORS.guard, alpha: 0.12 });
    ring.position.set(x, y);
    ring.blendMode = 'add';
    ring.scale.set(0.6);
    layer.addChild(ring);
    gsap
        .timeline({ onComplete: () => ring.destroy() })
        .to(ring.scale, { x: 1, y: 1, duration: 0.3, ease: 'back.out(2)' })
        .to(ring, { alpha: 0, duration: 0.6 }, 0.35);
}

/** A short jolt of the whole scene for heavy blows. */
export function shake(target: Container, power: number): void {
    if (reducedMotion()) return;
    const origin = { x: target.x, y: target.y };
    const timeline = gsap.timeline({ onComplete: () => target.position.set(origin.x, origin.y) });
    for (let index = 0; index < 6; index += 1) {
        const falloff = 1 - index / 6;
        timeline.to(target, {
            x: origin.x + (Math.random() - 0.5) * 2 * power * falloff,
            y: origin.y + (Math.random() - 0.5) * 2 * power * falloff,
            duration: 0.04,
        });
    }
}
