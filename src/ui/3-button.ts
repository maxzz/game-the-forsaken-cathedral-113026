import { gsap } from "gsap";
import { Container, FillGradient, Graphics, NineSliceSprite, Rectangle, Sprite, type Text, type Texture } from "pixi.js";
import { imageOf, texture } from "../game/8-assets-images";
import { audio } from "../game/8-assets-audio";
import { COLORS, SHADOW, displayStyle, label } from "../game/theme";
import { SOFT_RECT_BORDER, hollowTexture, softRectTexture, type Hollow } from "./7-soft-textures";

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonOptions {
    readonly text: string;
    readonly width: number;
    readonly height: number;
    readonly variant?: ButtonVariant;
    readonly icon?: Texture;
    readonly fontSize?: number;
    readonly onPress: () => void;
}

/** The plate is 220 px tall; every part of a button scales from that. */
const PLATE_HEIGHT = 220;
const PLATE_SLICE = { x: 74, y: 62 };
/** Must stay inside the frame's outer edge and the corner slices, so the fill beneath is never seen outside it. */
const PLATE_HOLLOW: Hollow = { x: 8, y: 22, radius: 30 };
/** The ornament is a strip of the plate's top edge; below its frame band is plate interior. */
const ORNAMENT_HOLLOW: Hollow = { x: 0, y: 0, radius: 0 };

//---------------------------------------------------------------------------

export class Button extends Container {
    readonly variant: ButtonVariant;
    private readonly halo: NineSliceSprite;
    private readonly face: Container;
    private readonly caption: Text;
    private readonly glyph: Sprite | null = null;
    private enabled = true;
    private hovered = false;

    constructor(private readonly options: ButtonOptions) {
        super({ eventMode: 'static', cursor: 'pointer' });
        this.variant = options.variant ?? 'secondary';
        const { width, height } = options;
        const k = height / PLATE_HEIGHT;

        this.halo = new NineSliceSprite({
            texture: softRectTexture(),
            leftWidth: SOFT_RECT_BORDER,
            rightWidth: SOFT_RECT_BORDER,
            topHeight: SOFT_RECT_BORDER,
            bottomHeight: SOFT_RECT_BORDER,
            width: width + 70,
            height: height + 60,
        });
        this.halo.position.set(-35, -30);
        this.halo.tint = this.variant === 'primary' ? COLORS.goldBright : COLORS.gold;
        this.halo.alpha = this.variant === 'primary' ? 0.22 : 0;
        this.halo.blendMode = 'add';

        this.face = new Container();
        this.face.pivot.set(width / 2, height / 2);
        this.face.position.set(width / 2, height / 2);

        const plate = new NineSliceSprite({
            texture: texture('button'),
            leftWidth: PLATE_SLICE.x,
            rightWidth: PLATE_SLICE.x,
            topHeight: PLATE_SLICE.y,
            bottomHeight: PLATE_SLICE.y,
            width: width / k,
            height: PLATE_HEIGHT,
        });
        plate.scale.set(k);
        this.face.addChild(plate);

        if (this.variant === 'primary') {
            const { x, y, radius } = PLATE_HOLLOW;
            const warm = new Graphics()
                .roundRect(x * k, y * k, width - 2 * x * k, height - 2 * y * k, radius * k)
                .fill(
                    new FillGradient({
                        type: 'linear',
                        start: { x: 0, y: 0 },
                        end: { x: 0, y: 1 },
                        colorStops: [
                            { offset: 0, color: 0x9a7a3c },
                            { offset: 0.55, color: 0x5e4219 },
                            { offset: 1, color: 0x3a280c },
                        ],
                        textureSpace: 'local',
                    }),
                );
            warm.alpha = 0.9;
            const frame = new NineSliceSprite({
                texture: hollowTexture('button-frame', imageOf('button'), PLATE_HOLLOW),
                leftWidth: PLATE_SLICE.x,
                rightWidth: PLATE_SLICE.x,
                topHeight: PLATE_SLICE.y,
                bottomHeight: PLATE_SLICE.y,
                width: width / k,
                height: PLATE_HEIGHT,
            });
            frame.scale.set(k);
            this.face.addChild(warm, frame);
            const ornamentArt = imageOf('buttonOrnament');
            const ornamentTexture = hollowTexture('button-ornament', ornamentArt, ORNAMENT_HOLLOW, { x: 8, y: ornamentArt.height - 4 });
            for (const flip of [1, -1]) {
                const ornament = new Sprite(ornamentTexture);
                ornament.anchor.set(0.5, 0);
                ornament.scale.set(k, k * flip);
                ornament.position.set(width / 2, flip === 1 ? 0 : height);
                this.face.addChild(ornament);
            }
        }

        const size = options.fontSize ?? Math.round(height * 0.32);
        this.caption = label(
            options.text,
            displayStyle(size, {
                fill: this.variant === 'primary' ? COLORS.goldBright : COLORS.ink,
                dropShadow: SHADOW,
            }),
            0.5,
            0.5,
        );
        if (options.icon) {
            this.glyph = new Sprite(options.icon);
            this.glyph.anchor.set(0.5);
            this.glyph.setSize(height * 0.62);
            this.face.addChild(this.glyph);
        }
        this.face.addChild(this.caption);
        this.layoutCaption();

        this.addChild(this.halo, this.face);
        this.hitArea = new Rectangle(0, 0, width, height);
        this.accessible = true;
        this.accessibleType = 'button';
        this.accessibleTitle = options.text;

        this.on('pointerover', () => this.setHovered(true));
        this.on('pointerout', () => this.setHovered(false));
        this.on('pointerdown', () => {
            if (!this.enabled) return;
            gsap.to(this.face.scale, { x: 0.96, y: 0.96, duration: 0.08 });
        });
        this.on('pointerupoutside', () => gsap.to(this.face.scale, { x: 1, y: 1, duration: 0.15 }));
        this.on('pointertap', () => this.press());
    }

    get buttonWidth(): number {
        return this.options.width;
    }

    get isEnabled(): boolean {
        return this.enabled;
    }

    setText(text: string): void {
        if (this.caption.text === text) return;
        this.caption.text = text;
        this.accessibleTitle = text;
        this.layoutCaption();
    }

    /** Centres icon and caption together, shrinking the caption when it would touch the plate's ends. */
    private layoutCaption(): void {
        const { width, height } = this.options;
        const gap = 10;
        const iconSize = this.glyph ? height * 0.62 : 0;
        const room = width - height * 0.7 - (this.glyph ? iconSize + gap : 0);
        this.caption.scale.set(1);
        if (this.caption.width > room) this.caption.scale.set(room / this.caption.width);
        const total = (this.glyph ? iconSize + gap : 0) + this.caption.width;
        const left = width / 2 - total / 2;
        this.glyph?.position.set(left + iconSize / 2, height / 2);
        this.caption.position.set(left + (this.glyph ? iconSize + gap : 0) + this.caption.width / 2, height / 2 + 1);
    }

    setEnabled(enabled: boolean): this {
        this.enabled = enabled;
        this.eventMode = enabled ? 'static' : 'none';
        this.cursor = enabled ? 'pointer' : 'default';
        this.face.alpha = enabled ? 1 : 0.42;
        this.halo.visible = enabled;
        if (!enabled) this.setHovered(false);
        return this;
    }

    /** Runs the action as if clicked, for keyboard shortcuts. */
    press(): void {
        if (!this.enabled || !this.visible) return;
        audio.play('uiClick', { volume: 0.7 });
        gsap.to(this.face.scale, { x: 1, y: 1, duration: 0.18, ease: 'back.out(3)' });
        this.options.onPress();
    }

    private setHovered(hovered: boolean): void {
        if (this.hovered === hovered) return;
        this.hovered = hovered;
        gsap.to(this.halo, { alpha: hovered ? 0.55 : this.variant === 'primary' ? 0.22 : 0, duration: 0.2 });
        gsap.to(this.face.scale, { x: hovered ? 1.03 : 1, y: hovered ? 1.03 : 1, duration: 0.2 });
    }
}
