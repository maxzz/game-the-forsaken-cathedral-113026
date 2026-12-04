import { gsap } from "gsap";
import { Container, Graphics, Rectangle, type Text } from "pixi.js";
import { disposeChildren } from "../../game/motion";
import { COLORS, displayStyle, label, uiStyle } from "../../game/theme";

const WIDTH = 430;
/** Ends above the dice that sit over the first acolyte's plate. */
const HEIGHT = 184;
const PADDING = 16;
const HEADER = 34;

//---------------------------------------------------------------------------

/** The chronicle: every line the rules wrote, newest at the bottom, older ones fading. */
export class CombatLog extends Container {
    private readonly lines = new Container();
    private readonly entries: Text[] = [];
    private scroll = 0;
    private shown = 0;
    private open = true;

    constructor() {
        super({ eventMode: 'static' });
        const back = new Graphics()
            .roundRect(0, 0, WIDTH, HEIGHT, 14)
            .fill({ color: 0x080a12, alpha: 0.78 })
            .roundRect(0, 0, WIDTH, HEIGHT, 14)
            .stroke({ width: 1, color: COLORS.gold, alpha: 0.35 });
        const title = label('CHRONICLE', displayStyle(14, { fill: COLORS.gold, letterSpacing: 3 }));
        title.position.set(PADDING, 11);
        const mask = new Graphics().rect(0, HEADER, WIDTH, HEIGHT - HEADER - 8).fill(0xffffff);
        this.lines.mask = mask;
        this.addChild(back, title, this.lines, mask);
        this.hitArea = new Rectangle(0, 0, WIDTH, HEIGHT);
        this.on('wheel', (event) => {
            this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + event.deltaY * 0.6));
            this.layout(false);
        });
    }

    toggle(): void {
        this.open = !this.open;
        gsap.to(this, { alpha: this.open ? 1 : 0, duration: 0.25 });
        this.eventMode = this.open ? 'static' : 'none';
    }

    update(log: readonly string[]): void {
        if (log.length < this.shown) {
            disposeChildren(this.lines);
            this.entries.length = 0;
            this.shown = 0;
        }
        for (let index = this.shown; index < log.length; index += 1) {
            const entry = label(log[index]!, uiStyle(15, { fill: COLORS.ink, wordWrap: true, wordWrapWidth: WIDTH - PADDING * 2, lineHeight: 20 }));
            entry.x = PADDING;
            this.lines.addChild(entry);
            this.entries.push(entry);
            if (this.shown > 0) gsap.from(entry, { x: PADDING - 14, duration: 0.3, ease: 'power2.out' });
        }
        this.shown = log.length;
        this.scroll = 0;
        this.layout(true);
        this.visible = log.length > 0;
    }

    private maxScroll(): number {
        const total = this.entries.reduce((sum, entry) => sum + entry.height + 6, 0);
        return Math.max(0, total - (HEIGHT - HEADER - 12));
    }

    /** Lines start under the header; once they overflow, scroll 0 shows the newest line at the bottom edge. */
    private layout(animate: boolean): void {
        const total = this.entries.reduce((sum, entry) => sum + entry.height + 6, 0);
        let y = Math.min(HEIGHT - 12 + this.scroll, HEADER + 2 + total);
        for (let index = this.entries.length - 1; index >= 0; index -= 1) {
            const entry = this.entries[index]!;
            y -= entry.height + 6;
            entry.y = y;
            const age = this.entries.length - 1 - index;
            const alpha = Math.max(0.35, 1 - age * 0.12);
            if (animate) gsap.to(entry, { alpha, duration: 0.3 });
            else entry.alpha = alpha;
            entry.visible = y > HEADER - entry.height && y < HEIGHT;
        }
    }
}
