import { gsap } from "gsap";
import { Circle, Container, Graphics } from "pixi.js";
import { audio } from "../game/8-assets-audio";
import { COLORS } from "../game/theme";

export type Glyph = 'up' | 'down' | 'remove' | 'add' | 'sound' | 'muted' | 'scroll';

//---------------------------------------------------------------------------

/** A small round stone button with a gold ring, for reordering and toggles. */
export class IconButton extends Container {
    private readonly ring = new Graphics();
    private readonly symbol = new Graphics();
    private enabled = true;

    constructor(
        private glyph: Glyph,
        private readonly radius: number,
        private readonly onPress: () => void,
        title: string,
    ) {
        super({ eventMode: 'static', cursor: 'pointer' });
        this.addChild(this.ring, this.symbol);
        this.hitArea = new Circle(0, 0, radius + 4);
        this.accessible = true;
        this.accessibleType = 'button';
        this.accessibleTitle = title;
        this.draw(false);
        this.on('pointerover', () => this.draw(true));
        this.on('pointerout', () => this.draw(false));
        this.on('pointertap', () => this.press());
    }

    setGlyph(glyph: Glyph): void {
        this.glyph = glyph;
        this.draw(false);
    }

    setEnabled(enabled: boolean): this {
        this.enabled = enabled;
        this.eventMode = enabled ? 'static' : 'none';
        this.alpha = enabled ? 1 : 0.3;
        return this;
    }

    press(): void {
        if (!this.enabled) return;
        audio.play('uiClick', { volume: 0.5, rate: 1.15 });
        gsap.fromTo(this.scale, { x: 0.85, y: 0.85 }, { x: 1, y: 1, duration: 0.25, ease: 'back.out(3)' });
        this.onPress();
    }

    private draw(hovered: boolean): void {
        const r = this.radius;
        this.ring
            .clear()
            .circle(0, 0, r)
            .fill({ color: hovered ? 0x232a3d : 0x141824 })
            .circle(0, 0, r)
            .stroke({ width: 2, color: hovered ? COLORS.goldBright : COLORS.gold, alpha: hovered ? 1 : 0.75 });
        const s = r * 0.42;
        const g = this.symbol.clear();
        const stroke = { width: Math.max(2, r * 0.13), color: hovered ? COLORS.goldBright : COLORS.ink, cap: 'round', join: 'round' } as const;
        switch (this.glyph) {
            case 'up':
                g.moveTo(-s, s * 0.45).lineTo(0, -s * 0.55).lineTo(s, s * 0.45).stroke(stroke);
                break;
            case 'down':
                g.moveTo(-s, -s * 0.45).lineTo(0, s * 0.55).lineTo(s, -s * 0.45).stroke(stroke);
                break;
            case 'remove':
                g.moveTo(-s * 0.8, -s * 0.8).lineTo(s * 0.8, s * 0.8).moveTo(s * 0.8, -s * 0.8).lineTo(-s * 0.8, s * 0.8).stroke(stroke);
                break;
            case 'add':
                g.moveTo(-s, 0).lineTo(s, 0).moveTo(0, -s).lineTo(0, s).stroke(stroke);
                break;
            case 'scroll':
                g.moveTo(-s, -s * 0.6).lineTo(s, -s * 0.6).moveTo(-s, 0).lineTo(s, 0).moveTo(-s, s * 0.6).lineTo(s * 0.4, s * 0.6).stroke(stroke);
                break;
            case 'sound':
            case 'muted': {
                g.poly([-s, -s * 0.35, -s * 0.45, -s * 0.35, s * 0.1, -s * 0.85, s * 0.1, s * 0.85, -s * 0.45, s * 0.35, -s, s * 0.35]).fill({ color: stroke.color });
                if (this.glyph === 'sound') {
                    g.arc(s * 0.15, 0, s * 0.55, -0.9, 0.9).stroke({ ...stroke, width: stroke.width * 0.8 });
                    g.arc(s * 0.15, 0, s * 0.95, -0.9, 0.9).stroke({ ...stroke, width: stroke.width * 0.8 });
                } else {
                    g.moveTo(s * 0.4, -s * 0.45).lineTo(s * 1.1, s * 0.45).moveTo(s * 1.1, -s * 0.45).lineTo(s * 0.4, s * 0.45).stroke(stroke);
                }
                break;
            }
        }
    }
}
