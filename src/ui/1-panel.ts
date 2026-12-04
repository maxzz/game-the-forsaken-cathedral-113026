import { Container, Graphics, NineSliceSprite, type Text } from "pixi.js";
import { texture } from "../game/8-assets-images";
import { COLORS, SHADOW, displayStyle, label } from "../game/theme";

export interface PanelOptions {
    readonly width: number;
    readonly height: number;
    readonly title?: string;
    /** How large the gold corners are drawn, relative to the 1024 px source. */
    readonly scale?: number;
    readonly alpha?: number;
}

const BORDER = 132;

//---------------------------------------------------------------------------

/** Dark slate panel in the antique-gold frame, with an optional engraved title. */
export class Panel extends Container {
    readonly frame: NineSliceSprite;
    readonly title: Text | null;
    readonly contentTop: number;

    constructor(readonly options: PanelOptions) {
        super();
        const k = options.scale ?? 0.3;
        this.frame = new NineSliceSprite({
            texture: texture('panel'),
            leftWidth: BORDER,
            rightWidth: BORDER,
            topHeight: BORDER,
            bottomHeight: BORDER,
            width: options.width / k,
            height: options.height / k,
        });
        this.frame.scale.set(k);
        this.frame.alpha = options.alpha ?? 0.96;
        this.addChild(this.frame);
        this.title = null;
        this.contentTop = 22;
        if (options.title) {
            const title = label(options.title.toUpperCase(), displayStyle(17, { fill: COLORS.gold, letterSpacing: 3, dropShadow: SHADOW }), 0.5, 0);
            title.position.set(options.width / 2, 20);
            const rule = new Graphics();
            const ruleY = 20 + title.height + 8;
            rule
                .moveTo(36, ruleY)
                .lineTo(options.width - 36, ruleY)
                .stroke({ width: 1, color: COLORS.gold, alpha: 0.35 })
                .circle(options.width / 2, ruleY, 3)
                .fill({ color: COLORS.gold, alpha: 0.8 });
            this.addChild(title, rule);
            this.title = title;
            this.contentTop = ruleY + 14;
        }
    }
}
