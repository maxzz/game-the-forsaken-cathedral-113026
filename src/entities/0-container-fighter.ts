import { gsap } from "gsap";
import { AnimatedSprite, ColorMatrixFilter, Container, Sprite, type Filter } from "pixi.js";
import { type Animation } from "../game/8-assets-images";
import { reducedMotion } from "../game/motion";
import { glowTexture } from "../ui/7-soft-textures";

/** Where the feet sit in a 512 px cell, and how a sheet is scaled to match the idle sheet. */
export interface SheetMetrics {
    readonly anchorX: number;
    readonly anchorY: number;
    /** Multiplier on top of the idle scale, so both sheets show the figure at one size. */
    readonly scale: number;
}

export interface FighterArt {
    readonly idle: Animation;
    readonly attack: Animation;
    readonly idleMetrics: SheetMetrics;
    readonly attackMetrics: SheetMetrics;
    /** Height of the standing figure inside an idle cell, in source pixels. */
    readonly figureHeight: number;
    /** Centre of the feet across an idle cell, in source pixels; the shadow falls there. */
    readonly footX: number;
    /** Attack frame on which the blow lands. */
    readonly impactFrame: number;
    /** How far the fighter steps in while attacking. */
    readonly lunge: number;
    /** 1 faces right (acolytes), -1 faces left (the warden). */
    readonly facing: 1 | -1;
}

const SHADOW_ALPHA = 0.5;
const CONTACT_ALPHA = 0.85;

//---------------------------------------------------------------------------

/** Shared body of the heroes and the warden: idle loop, attack, recoil, fall. */
export abstract class Fighter extends Container {
    readonly figureHeight: number;
    protected readonly body = new Container();
    /** Shadow and selection ring: they follow the body's steps but stay on the floor. */
    private readonly ground = new Container();
    private readonly idle: AnimatedSprite;
    private readonly attack: AnimatedSprite;
    private readonly shadow: Sprite;
    private readonly contact: Sprite;
    private readonly ring: Sprite;
    private readonly flash = new ColorMatrixFilter();
    private readonly grey = new ColorMatrixFilter();
    private fallen = false;
    private ringTween: gsap.core.Tween | null = null;

    protected constructor(
        private readonly art: FighterArt,
        height: number,
        extraFilters: Filter[] = [],
    ) {
        super();
        this.figureHeight = height;
        const baseScale = height / art.figureHeight;
        const cell = art.idle.frames[0]!.width;
        const footX = (art.footX - art.idleMetrics.anchorX * cell) * baseScale;

        this.shadow = new Sprite(glowTexture());
        this.shadow.anchor.set(0.5);
        this.shadow.tint = 0x000000;
        this.shadow.alpha = SHADOW_ALPHA;
        this.shadow.setSize(height * 0.58, height * 0.1);
        this.shadow.position.set(footX, -2);

        this.contact = new Sprite(glowTexture());
        this.contact.anchor.set(0.5);
        this.contact.tint = 0x000000;
        this.contact.alpha = CONTACT_ALPHA;
        this.contact.setSize(height * 0.3, height * 0.035);
        this.contact.position.set(footX, -1);

        this.ring = new Sprite(glowTexture());
        this.ring.anchor.set(0.5);
        this.ring.tint = 0xf2d78e;
        this.ring.blendMode = 'add';
        this.ring.setSize(height * 0.7, height * 0.13);
        this.ring.position.set(footX, -2);
        this.ring.alpha = 0;
        this.ground.addChild(this.shadow, this.contact, this.ring);

        this.idle = this.makeSprite(art.idle, art.idleMetrics, baseScale);
        this.idle.loop = true;
        this.idle.animationSpeed = (art.idle.fps / 60) * (0.9 + Math.random() * 0.2);
        this.idle.gotoAndPlay(Math.floor(Math.random() * art.idle.frames.length));
        this.attack = this.makeSprite(art.attack, art.attackMetrics, baseScale);
        this.attack.loop = false;
        this.attack.animationSpeed = art.attack.fps / 60;
        this.attack.visible = false;

        this.flash.enabled = false;
        this.grey.desaturate();
        this.grey.brightness(0.5, true);
        this.grey.enabled = false;
        this.body.filters = [...extraFilters, this.flash, this.grey];
        this.body.addChild(this.idle, this.attack);
        this.addChild(this.ground, this.body);
    }

    get isFallen(): boolean {
        return this.fallen;
    }

    /** Top of the head, in the parent's space. */
    get headY(): number {
        return this.y - this.figureHeight;
    }

    get chestY(): number {
        return this.y - this.figureHeight * 0.6;
    }

    setActive(active: boolean): void {
        this.ringTween?.kill();
        if (active) {
            this.ring.alpha = 0.35;
            this.ringTween = gsap.to(this.ring, { alpha: 0.75, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        } else {
            this.ringTween = gsap.to(this.ring, { alpha: 0, duration: 0.3 });
        }
    }

    setFallen(fallen: boolean, animate: boolean): void {
        if (this.fallen === fallen) return;
        this.fallen = fallen;
        this.grey.enabled = fallen;
        if (fallen) {
            this.idle.stop();
            this.setActive(false);
            const vars = { rotation: -0.1 * this.art.facing, y: 10, alpha: 0.82 };
            if (animate && !reducedMotion()) gsap.to(this.body, { ...vars, duration: 0.7, ease: 'power2.in' });
            else gsap.set(this.body, vars);
            gsap.to(this.shadow, { alpha: SHADOW_ALPHA * 0.5, duration: 0.6 });
            gsap.to(this.contact, { alpha: CONTACT_ALPHA * 0.5, duration: 0.6 });
        } else {
            this.idle.play();
            gsap.set(this.body, { rotation: 0, y: 0, alpha: 1 });
            this.shadow.alpha = SHADOW_ALPHA;
            this.contact.alpha = CONTACT_ALPHA;
        }
    }

    /** Plays the attack; `onImpact` runs once, on the frame the blow lands. */
    strike(onImpact: () => void): Promise<void> {
        if (reducedMotion() || this.fallen) {
            onImpact();
            return Promise.resolve();
        }
        const { facing, lunge, impactFrame } = this.art;
        return new Promise((resolve) => {
            let landed = false;
            const land = (): void => {
                if (landed) return;
                landed = true;
                onImpact();
            };
            this.idle.visible = false;
            this.idle.stop();
            this.attack.visible = true;
            this.attack.onFrameChange = (frame) => {
                if (frame >= impactFrame) land();
            };
            this.attack.onComplete = () => {
                land();
                this.attack.visible = false;
                this.attack.onFrameChange = undefined;
                this.attack.onComplete = undefined;
                this.idle.visible = true;
                this.idle.play();
                resolve();
            };
            this.attack.gotoAndPlay(0);
            gsap
                .timeline()
                .to([this.body, this.ground], { x: facing * lunge, duration: 0.32, delay: 0.1, ease: 'power2.out' })
                .to([this.body, this.ground], { x: 0, duration: 0.4, delay: 0.35, ease: 'power2.inOut' });
        });
    }

    /** Flinch from a blow. Heavy blows knock the fighter back further. */
    recoil(heavy: boolean): void {
        const push = -this.art.facing * (heavy ? 34 : 18);
        this.flash.enabled = true;
        const state = { glow: 2.2 };
        gsap.to(state, {
            glow: 1,
            duration: 0.35,
            ease: 'power2.out',
            onUpdate: () => this.flash.brightness(state.glow, false),
            onComplete: () => {
                this.flash.enabled = false;
            },
        });
        if (reducedMotion()) return;
        gsap.fromTo([this.body, this.ground], { x: push }, { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
    }

    /** A brief lift and glow while a spell such as Hymn or Guard is spoken. */
    invoke(): Promise<void> {
        if (reducedMotion()) return Promise.resolve();
        return new Promise((resolve) => {
            gsap
                .timeline({ onComplete: resolve })
                .to(this.body, { y: -10, duration: 0.25, ease: 'power2.out' })
                .to(this.body, { y: 0, duration: 0.35, ease: 'power2.in' });
        });
    }

    private makeSprite(animation: Animation, metrics: SheetMetrics, baseScale: number): AnimatedSprite {
        const sprite = new AnimatedSprite({ textures: animation.frames, autoUpdate: true });
        sprite.anchor.set(metrics.anchorX, metrics.anchorY);
        sprite.scale.set(baseScale * metrics.scale);
        return sprite;
    }
}
