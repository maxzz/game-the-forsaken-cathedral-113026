import { gsap } from "gsap";
import { Container } from "pixi.js";
import { dispose } from "../../game/motion";
import { type Game } from "../../modules/9-types";
import { Panel } from "../../ui/1-panel";
import { DOCK_TOP } from "./layout";

export interface DockPanel extends Container {
    update(game: Game): void;
    primary(): void;
    hotkey(key: string): void;
}

//---------------------------------------------------------------------------

/** The bottom bar. It holds one panel at a time and slides between them. */
export class Dock extends Container {
    private current: DockPanel | null = null;
    private currentKey = '';
    private readonly frame: Panel;
    private shown = true;

    constructor() {
        super();
        this.frame = new Panel({ width: 1904, height: 1080 - DOCK_TOP - 4, scale: 0.26, alpha: 0.97 });
        this.frame.position.set(8, DOCK_TOP);
        this.addChild(this.frame);
    }

    get panel(): DockPanel | null {
        return this.current;
    }

    /** Shows the panel for `key`, building it only when the key changes. */
    present(key: string, build: () => DockPanel, game: Game): DockPanel {
        if (key !== this.currentKey || !this.current) {
            const old = this.current;
            if (old) {
                old.eventMode = 'none';
                gsap.to(old, { alpha: 0, y: 24, duration: 0.18, onComplete: () => dispose(old) });
            }
            const next = build();
            this.current = next;
            this.currentKey = key;
            this.addChild(next);
            gsap.fromTo(next, { alpha: 0, y: 24 }, { alpha: 1, y: 0, duration: 0.3, delay: old ? 0.1 : 0, ease: 'power2.out' });
        }
        this.current.update(game);
        return this.current;
    }

    setShown(shown: boolean): void {
        if (this.shown === shown) return;
        this.shown = shown;
        gsap.to(this, { y: shown ? 0 : 280, alpha: shown ? 1 : 0, duration: 0.35, ease: shown ? 'power2.out' : 'power2.in' });
        this.eventMode = shown ? 'auto' : 'none';
    }
}
