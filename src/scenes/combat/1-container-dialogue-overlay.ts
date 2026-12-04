import { gsap } from "gsap";
import { Container, Graphics, Rectangle, Sprite, type Text } from "pixi.js";
import { texture } from "../../game/8-assets-images";
import { reducedMotion } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { dialogueLines } from "../../modules/encounter";
import { hostOf } from "../../modules/state";
import { type Game } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { fadeTexture } from "../../ui/7-soft-textures";

const CHARS_PER_SECOND = 52;

export interface DialogueHandlers {
    next(): void;
    skip(): void;
}

//---------------------------------------------------------------------------

/** Narration over the nave, advanced by hand; the host may skip it (handoff, section 8). */
export class DialogueOverlay extends Container {
    private readonly line: Text;
    private readonly counter: Text;
    private readonly speaker: Text;
    private readonly nextButton: Button;
    private readonly skipButton: Button;
    private readonly lineCenter: number;
    private full = '';
    private typed = 0;
    private typing: gsap.core.Tween | null = null;
    private key = '';

    constructor(handlers: DialogueHandlers) {
        super({ eventMode: 'static' });
        const shade = new Sprite(fadeTexture());
        shade.setSize(1920, 560);
        shade.position.set(0, 520);
        shade.alpha = 0.9;
        const banner = new Sprite(texture('banner'));
        const scale = 1860 / banner.texture.width;
        banner.scale.set(scale);
        banner.position.set(30, 1080 - banner.height - 6);
        const top = banner.y;
        /** The painted panel inside the banner's frame, in design pixels. */
        const inner = { top: top + banner.height * 0.255, bottom: top + banner.height * 0.81 };
        this.speaker = label('', displayStyle(18, { fill: COLORS.gold, letterSpacing: 5, dropShadow: SHADOW }), 0.5, 0);
        this.speaker.position.set(960, inner.top + 18);
        const flourish = new Graphics();
        for (const side of [-1, 1]) {
            flourish
                .moveTo(960 + side * 120, inner.top + 30)
                .lineTo(960 + side * 300, inner.top + 30)
                .stroke({ width: 1, color: COLORS.gold, alpha: 0.45 })
                .circle(960 + side * 112, inner.top + 30, 2.5)
                .fill({ color: COLORS.gold, alpha: 0.8 });
        }
        this.counter = label('', uiStyle(15, { fill: COLORS.faint, fontWeight: '600', letterSpacing: 2 }), 1, 0);
        this.counter.position.set(1690, inner.top + 20);
        this.line = label('', uiStyle(30, { fill: COLORS.ink, align: 'center', wordWrap: true, wordWrapWidth: 1380, lineHeight: 42, dropShadow: SHADOW }), 0.5, 0);
        this.lineCenter = inner.top + 100;
        this.line.position.set(960, this.lineCenter);
        this.nextButton = new Button({ text: 'Continue', width: 280, height: 62, variant: 'primary', onPress: () => this.advance(handlers) });
        this.nextButton.position.set(960 - 290, inner.bottom - 76);
        this.skipButton = new Button({ text: 'Host skips', width: 260, height: 54, onPress: () => handlers.skip() });
        this.skipButton.position.set(980, inner.bottom - 72);
        this.addChild(shade, banner, flourish, this.counter, this.speaker, this.line, this.nextButton, this.skipButton);
        this.hitArea = new Rectangle(0, top, 1920, 1080 - top);
        this.on('pointertap', (event) => {
            if (event.target === this && this.typing) this.finishTyping();
        });
        this.visible = false;
    }

    update(game: Game): void {
        const show = game.phase === 'dialogue';
        if (!show) {
            if (this.visible) gsap.to(this, { alpha: 0, duration: 0.3, onComplete: () => void (this.visible = false) });
            this.key = '';
            return;
        }
        if (!this.visible) {
            this.visible = true;
            gsap.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4 });
        }
        const lines = dialogueLines(game);
        const key = `${game.dialogueKind}:${game.dialogueIndex}`;
        if (key === this.key) return;
        this.key = key;
        this.counter.text = `${game.dialogueIndex + 1} / ${lines.length}`;
        this.speaker.text = game.dialogueKind === 'intro' ? 'THE NAVE' : game.dialogueKind === 'victory' ? 'VICTORY' : 'DEFEAT';
        this.skipButton.setText(`${hostOf(game).name} skips`);
        this.type(lines[game.dialogueIndex] ?? '');
    }

    primary(handlers: DialogueHandlers): void {
        this.advance(handlers);
    }

    private advance(handlers: DialogueHandlers): void {
        if (this.typing) {
            this.finishTyping();
            return;
        }
        handlers.next();
    }

    private type(text: string): void {
        this.typing?.kill();
        this.full = text;
        this.line.text = text;
        this.line.y = Math.round(this.lineCenter - this.line.height / 2);
        if (reducedMotion()) {
            this.line.text = text;
            this.typing = null;
            return;
        }
        const state = { count: 0 };
        this.typed = 0;
        this.line.text = '';
        this.typing = gsap.to(state, {
            count: text.length,
            duration: text.length / CHARS_PER_SECOND,
            ease: 'none',
            onUpdate: () => {
                const count = Math.floor(state.count);
                if (count !== this.typed) {
                    this.typed = count;
                    this.line.text = text.slice(0, count);
                }
            },
            onComplete: () => {
                this.typing = null;
                this.line.text = text;
            },
        });
    }

    private finishTyping(): void {
        this.typing?.kill();
        this.typing = null;
        this.line.text = this.full;
    }
}
