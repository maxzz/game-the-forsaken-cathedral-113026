import { gsap } from "gsap";
import { Container, Graphics, Sprite } from "pixi.js";
import { icon } from "../../game/8-assets-images";
import { dispose } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { type Game } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { Panel } from "../../ui/1-panel";
import { glowTexture } from "../../ui/7-soft-textures";

//---------------------------------------------------------------------------

/** The victory overlay after the closing dialogue. */
export class ResultsOverlay extends Container {
    private content: Container | null = null;
    private button: Button | null = null;

    constructor(private readonly onNewCampaign: () => void) {
        super({ eventMode: 'static' });
        this.visible = false;
    }

    update(game: Game): void {
        const show = game.phase === 'results';
        if (show === this.visible) return;
        this.visible = show;
        if (!show) {
            if (this.content) dispose(this.content);
            this.content = null;
            this.button = null;
            return;
        }
        this.build(game);
    }

    primary(): void {
        this.button?.press();
    }

    private build(game: Game): void {
        const content = new Container();
        const dim = new Graphics().rect(0, 0, 1920, 1080).fill({ color: 0x030308, alpha: 0.7 });
        const light = new Sprite(glowTexture());
        light.anchor.set(0.5);
        light.position.set(960, 470);
        light.setSize(1400, 900);
        light.tint = 0xffe2a0;
        light.alpha = 0.18;
        light.blendMode = 'add';
        const width = 780;
        const height = 560;
        const panel = new Panel({ width, height, scale: 0.34 });
        panel.position.set(960 - width / 2, 250);
        const result = game.result;
        const eyebrow = label('ENCOUNTER WON', displayStyle(16, { fill: COLORS.gold, letterSpacing: 6 }), 0.5, 0);
        eyebrow.position.set(width / 2, 46);
        const title = label(result?.simultaneous ? 'Victory, by a shared fall' : 'The nave is held', displayStyle(46, { fill: COLORS.goldBright, dropShadow: { ...SHADOW, blur: 12 } }), 0.5, 0);
        title.position.set(width / 2, 78);
        const summary = label(`Round ${result?.rounds ?? game.round}. The warden lies at ${game.warden.hp}.`, uiStyle(20, { fill: COLORS.muted }), 0.5, 0);
        summary.position.set(width / 2, 148);
        panel.addChild(eyebrow, title, summary);
        game.players.forEach((player, index) => {
            const y = 204 + index * 52;
            const row = new Graphics()
                .roundRect(90, y, width - 180, 44, 10)
                .fill({ color: 0x0b0e18, alpha: 0.9 })
                .roundRect(90, y, width - 180, 44, 10)
                .stroke({ width: 1, color: COLORS.gold, alpha: 0.3 });
            const mark = new Sprite(icon(player.hp > 0 ? (player.isHost ? 'host' : 'attack') : 'fallen'));
            mark.setSize(32);
            mark.position.set(104, y + 6);
            const name = label(player.name, displayStyle(19, { fill: player.hp > 0 ? COLORS.ink : COLORS.faint }));
            name.position.set(148, y + 11);
            const hp = label(player.hp > 0 ? `${player.hp} / ${player.maxHp}` : 'fallen', uiStyle(18, { fill: player.hp > 0 ? COLORS.heal : COLORS.blood, fontWeight: '600' }), 1, 0);
            hp.position.set(width - 106, y + 11);
            panel.addChild(row, mark, name, hp);
        });
        if (result?.simultaneous) {
            const note = label('Both sides fell on the last blow. Victory takes precedence.', uiStyle(17, { fill: COLORS.muted }), 0.5, 0);
            note.position.set(width / 2, height - 138);
            panel.addChild(note);
        }
        const button = new Button({ text: 'New campaign', width: 320, height: 70, variant: 'primary', onPress: this.onNewCampaign });
        button.position.set(width / 2 - 160, height - 104);
        panel.addChild(button);
        content.addChild(dim, light, panel);
        this.addChild(content);
        this.content = content;
        this.button = button;
        gsap.from(dim, { alpha: 0, duration: 0.5 });
        gsap.from(panel, { alpha: 0, y: panel.y + 40, duration: 0.6, ease: 'power3.out' });
        gsap.to(light, { alpha: 0.32, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
}
