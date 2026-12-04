import { gsap } from "gsap";
import { ColorMatrixFilter, Container, Graphics, NineSliceSprite, Rectangle, Sprite, type Text } from "pixi.js";
import { ACTION_ICON, cardArt, icon, texture } from "../game/8-assets-images";
import { audio } from "../game/8-assets-audio";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../game/theme";
import { type ActionDef } from "../modules/9-types";
import { SOFT_RECT_BORDER, fadeTexture, softRectTexture } from "../ui/7-soft-textures";

export interface CardState {
    readonly selected: boolean;
    /** At least one unspent die meets the tier. */
    readonly affordable: boolean;
    readonly interactive: boolean;
}

const FRAME_ASPECT = 512 / 798;

//---------------------------------------------------------------------------

/** One action as a card: painted art in the cathedral frame, its die tier and effect. */
export class ActionCard extends Container {
    readonly cardWidth: number;
    readonly cardHeight: number;
    private readonly lift = new Container();
    private readonly halo: NineSliceSprite;
    private readonly ribbon: Container;
    private readonly ribbonText: Text;
    private readonly grey = new ColorMatrixFilter();
    private state: CardState = { selected: false, affordable: true, interactive: true };
    private hovered = false;

    constructor(
        readonly action: ActionDef,
        width: number,
        hotkey: number,
        private readonly onPress: (action: ActionDef) => void,
    ) {
        super({ eventMode: 'static', cursor: 'pointer' });
        this.cardWidth = width;
        this.cardHeight = width / FRAME_ASPECT;
        const w = width;
        const h = this.cardHeight;

        this.halo = new NineSliceSprite({
            texture: softRectTexture(),
            leftWidth: SOFT_RECT_BORDER,
            rightWidth: SOFT_RECT_BORDER,
            topHeight: SOFT_RECT_BORDER,
            bottomHeight: SOFT_RECT_BORDER,
            width: w + 80,
            height: h + 80,
        });
        this.halo.position.set(-40, -40);
        this.halo.tint = COLORS.goldBright;
        this.halo.blendMode = 'add';
        this.halo.alpha = 0;

        const window = { x: w * 0.13, y: h * 0.11, width: w * 0.74, height: h * 0.8 };
        const art = new Sprite(cardArt(action.kind));
        const cover = Math.max(window.width / art.texture.width, window.height / art.texture.height);
        art.scale.set(cover);
        art.position.set(window.x + (window.width - art.width) / 2, window.y);
        const mask = new Graphics().roundRect(window.x, window.y, window.width, window.height, w * 0.14).fill(0xffffff);
        art.mask = mask;
        const shade = new Sprite(fadeTexture());
        shade.position.set(window.x, window.y + window.height * 0.32);
        shade.setSize(window.width, window.height * 0.68);
        shade.alpha = 0.92;
        shade.mask = new Graphics().roundRect(window.x, window.y, window.width, window.height, w * 0.14).fill(0xffffff);

        const frame = new Sprite(texture('cardFrame'));
        frame.setSize(w, h);

        const title = label(action.name.toUpperCase(), displayStyle(w * 0.115, { fill: COLORS.goldBright, letterSpacing: 1.5, dropShadow: SHADOW }), 0.5, 0);
        title.position.set(w / 2, h * 0.585);
        if (title.width > w * 0.7) title.scale.set((w * 0.7) / title.width);
        const summary = label(
            action.summary,
            uiStyle(w * 0.085, { fill: COLORS.ink, fontWeight: '500', align: 'center', wordWrap: true, wordWrapWidth: w * 0.66, lineHeight: w * 0.105, dropShadow: SHADOW }),
            0.5,
            0,
        );
        summary.position.set(w / 2, h * 0.67);
        const glyph = new Sprite(icon(ACTION_ICON[action.kind]));
        glyph.anchor.set(0.5);
        glyph.setSize(w * 0.2);
        glyph.position.set(w / 2, h * 0.835);

        const tier = new Container();
        tier.position.set(w / 2, h * 0.075);
        const disc = new Graphics()
            .circle(0, 0, w * 0.13)
            .fill({ color: 0x0c0f18 })
            .circle(0, 0, w * 0.13)
            .stroke({ width: 2, color: COLORS.gold });
        const tierText = label(action.tier <= 1 ? 'ANY' : `${action.tier}+`, displayStyle(action.tier <= 1 ? w * 0.075 : w * 0.105, { fill: COLORS.goldBright }), 0.5, 0.5);
        tierText.position.set(0, 1);
        tier.addChild(disc, tierText);

        const key = label(String(hotkey), uiStyle(w * 0.08, { fill: COLORS.faint, fontWeight: '600' }), 0.5, 0.5);
        key.position.set(w * 0.13, h * 0.06);

        this.ribbon = new Container();
        const ribbonBack = new Graphics().roundRect(-w * 0.4, -15, w * 0.8, 30, 8).fill({ color: 0x3d1010, alpha: 0.95 }).stroke({ width: 1.5, color: COLORS.blood });
        this.ribbonText = label('', uiStyle(w * 0.085, { fill: 0xffd2c8, fontWeight: '600' }), 0.5, 0.5);
        this.ribbon.addChild(ribbonBack, this.ribbonText);
        this.ribbon.position.set(w / 2, h * 0.42);
        this.ribbon.visible = false;

        this.lift.addChild(art, mask, shade, shade.mask as Graphics, frame, title, summary, glyph, tier, key, this.ribbon);
        this.lift.pivot.set(w / 2, h);
        this.lift.position.set(w / 2, h);
        this.addChild(this.halo, this.lift);
        this.grey.desaturate();
        this.grey.brightness(0.55, true);
        this.hitArea = new Rectangle(0, -34, w, h + 34);
        this.accessible = true;
        this.accessibleType = 'button';
        this.accessibleTitle = `${action.name}, needs ${action.tier} or more. ${action.summary}`;

        this.on('pointerover', () => this.setHovered(true));
        this.on('pointerout', () => this.setHovered(false));
        this.on('pointertap', () => this.press());
    }

    press(): void {
        if (!this.state.interactive) return;
        audio.play('cardPick', { volume: 0.8, rate: 0.95 + Math.random() * 0.1 });
        this.onPress(this.action);
    }

    setState(state: CardState): void {
        const changed = state.selected !== this.state.selected || state.affordable !== this.state.affordable || state.interactive !== this.state.interactive;
        this.state = state;
        if (!changed) return;
        this.cursor = state.interactive ? 'pointer' : 'default';
        this.lift.filters = state.affordable ? [] : [this.grey];
        this.ribbon.visible = !state.affordable && state.interactive;
        this.ribbonText.text = `NEEDS ${this.action.tier}+`;
        this.lift.alpha = state.interactive ? 1 : 0.72;
        this.animate();
    }

    private setHovered(hovered: boolean): void {
        if (hovered === this.hovered) return;
        this.hovered = hovered;
        this.animate();
    }

    private animate(): void {
        const { selected, interactive } = this.state;
        const hovered = this.hovered && interactive;
        const y = selected ? -34 : hovered ? -16 : 0;
        const scale = selected ? 1.05 : hovered ? 1.02 : 1;
        const halo = selected ? 0.85 : hovered ? 0.35 : 0;
        gsap.to(this.lift, { y: this.cardHeight + y, duration: 0.22, ease: 'power2.out' });
        gsap.to(this.lift.scale, { x: scale, y: scale, duration: 0.22, ease: 'power2.out' });
        gsap.to(this.halo, { alpha: halo, y: y - 40, duration: 0.22 });
    }
}
