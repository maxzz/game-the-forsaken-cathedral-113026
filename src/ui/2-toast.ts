import { gsap } from "gsap";
import { Container, Graphics } from "pixi.js";
import { dispose } from "../game/motion";
import { COLORS, uiStyle, label } from "../game/theme";

//---------------------------------------------------------------------------

/** A short notice for refused moves, such as a die below a card's tier. */
export class Toast extends Container {
    private current: Container | null = null;

    show(message: string, x: number, y: number, tone: 'warn' | 'info' = 'warn'): void {
        if (this.current) dispose(this.current);
        const item = new Container();
        const text = label(message, uiStyle(22, { fill: tone === 'warn' ? 0xffd9cf : COLORS.ink, fontWeight: '500' }), 0.5, 0.5);
        const width = text.width + 56;
        const height = 50;
        const plate = new Graphics()
            .roundRect(-width / 2, -height / 2, width, height, 14)
            .fill({ color: tone === 'warn' ? 0x3a1414 : 0x141a28, alpha: 0.94 })
            .roundRect(-width / 2, -height / 2, width, height, 14)
            .stroke({ width: 1.5, color: tone === 'warn' ? COLORS.blood : COLORS.gold, alpha: 0.85 });
        item.addChild(plate, text);
        item.position.set(x, y + 14);
        item.alpha = 0;
        this.addChild(item);
        this.current = item;
        gsap
            .timeline({
                onComplete: () => {
                    if (this.current === item) this.current = null;
                    dispose(item);
                },
            })
            .to(item, { alpha: 1, y, duration: 0.2, ease: 'power2.out' })
            .to(item, { alpha: 0, y: y - 10, duration: 0.35, delay: 1.8 });
    }
}
