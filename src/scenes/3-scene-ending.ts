import { gsap } from "gsap";
import { ColorMatrixFilter, Container, Graphics, Sprite } from "pixi.js";
import { DustMotes } from "../entities/0-container-dust-motes";
import { icon, texture } from "../game/8-assets-images";
import { dispose, reducedMotion } from "../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../game/theme";
import { type AppState } from "../modules/9-types";
import { Button } from "../ui/3-button";
import { Panel } from "../ui/1-panel";
import { vignetteTexture } from "../ui/7-soft-textures";
import { type Scene, type SceneContext } from "./9-scene";

//---------------------------------------------------------------------------

/** The dedicated campaign ending (handoff, section 8), reached when every acolyte has fallen. */
export class EndingScene implements Scene {
    readonly view = new Container();
    private readonly embers = new DustMotes({ x: 0, y: 300, width: 1920, height: 780 }, 50, 0xff8a50);
    private readonly button: Button;

    constructor(context: SceneContext, state: AppState) {
        if (state.screen !== 'play') throw new Error('The ending needs a finished encounter');
        const game = state.game;
        const background = new Sprite(texture('location'));
        const cover = Math.max(1920 / background.texture.width, 1080 / background.texture.height);
        background.anchor.set(0.5);
        background.position.set(960, 540);
        background.scale.set(cover * 1.05);
        const mood = new ColorMatrixFilter();
        mood.desaturate();
        mood.brightness(0.55, true);
        const blood = new ColorMatrixFilter();
        blood.tint(0xc07070, true);
        background.filters = [mood, blood];
        if (!reducedMotion()) gsap.to(background.scale, { x: cover * 1.12, y: cover * 1.12, duration: 30, ease: 'none' });
        const veil = new Graphics().rect(0, 0, 1920, 1080).fill({ color: 0x0a0204, alpha: 0.45 });
        const vignette = new Sprite(vignetteTexture());
        vignette.setSize(1920, 1080);

        const width = 860;
        const rowsTop = 250;
        const standingY = rowsTop + game.players.length * 50 + 22;
        const buttonY = standingY + 58;
        const height = buttonY + 72 + 50;
        const panel = new Panel({ width, height, scale: 0.34 });
        panel.position.set(960 - width / 2, Math.round(540 - height / 2));
        const eyebrow = label('CAMPAIGN ENDING', displayStyle(16, { fill: COLORS.blood, letterSpacing: 6 }), 0.5, 0);
        eyebrow.position.set(width / 2, 50);
        const title = label('The nave keeps its dead', displayStyle(50, { fill: COLORS.goldBright, dropShadow: { ...SHADOW, blur: 14 } }), 0.5, 0);
        title.position.set(width / 2, 82);
        const lede = label(
            'Defeat was left undecided in the design. This prototype ends the campaign when every acolyte has fallen, and gives that ending its own screen.',
            uiStyle(19, { fill: COLORS.muted, align: 'center', wordWrap: true, wordWrapWidth: width - 140 }),
            0.5,
            0,
        );
        lede.position.set(width / 2, 160);
        panel.addChild(eyebrow, title, lede);
        const rounds = game.result?.rounds ?? game.round;
        game.players.forEach((player, index) => {
            const y = rowsTop + index * 50;
            const skull = new Sprite(icon('fallen'));
            skull.setSize(34);
            const line = label(`${player.name} has fallen`, displayStyle(20, { fill: COLORS.ink }));
            const rowWidth = 34 + 14 + line.width;
            skull.position.set(width / 2 - rowWidth / 2, y);
            line.position.set(skull.x + 48, y + 6);
            panel.addChild(skull, line);
        });
        const standing = label(
            `The campaign ended in round ${rounds}. The warden still stands at ${game.warden.hp} of ${game.warden.maxHp}.`,
            uiStyle(19, { fill: COLORS.foe }),
            0.5,
            0,
        );
        standing.position.set(width / 2, standingY);
        this.button = new Button({ text: 'Begin another campaign', width: 400, height: 72, variant: 'primary', onPress: () => context.store.dispatch({ type: 'new-campaign' }) });
        this.button.position.set(width / 2 - 200, buttonY);
        panel.addChild(standing, this.button);

        this.view.addChild(background, veil, this.embers, vignette, panel);
        gsap.from(panel, { alpha: 0, y: panel.y + 40, duration: 0.9, delay: 0.3, ease: 'power3.out' });
    }

    onState(): void { }

    tick(seconds: number): void {
        this.embers.tick(seconds);
    }

    primary(): void {
        this.button.press();
    }

    hotkey(): void { }

    setPointer(): void { }

    destroy(): void {
        dispose(this.view);
    }
}
