import { Container, Sprite, type Text } from "pixi.js";
import { audio } from "../../game/8-assets-audio";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { PHASE_CAPTION } from "../../modules/8-config";
import { type Game } from "../../modules/9-types";
import { IconButton } from "../../ui/4-button-icon";
import { fadeTexture } from "../../ui/7-soft-textures";

//---------------------------------------------------------------------------

/** Round, host and what the phase asks for, with the sound and chronicle toggles. */
export class TopBar extends Container {
    private readonly round: Text;
    private readonly host: Text;
    private readonly caption: Text;
    private readonly sound: IconButton;
    private readonly unsubscribe: () => void;

    constructor(onToggleLog: () => void) {
        super();
        const shade = new Sprite(fadeTexture());
        shade.anchor.set(0, 1);
        shade.scale.y = -1;
        shade.setSize(1920, 110);
        shade.position.set(0, 0);
        shade.alpha = 0.85;
        this.round = label('', displayStyle(26, { fill: COLORS.gold, letterSpacing: 4, dropShadow: SHADOW }));
        this.round.position.set(28, 16);
        this.host = label('', uiStyle(17, { fill: COLORS.muted, dropShadow: SHADOW }));
        this.host.position.set(30, 50);
        this.caption = label('', uiStyle(19, { fill: COLORS.ink, align: 'center', dropShadow: SHADOW }), 0.5, 0);
        this.caption.position.set(960, 22);
        this.sound = new IconButton(audio.muted ? 'muted' : 'sound', 22, () => audio.setMuted(!audio.muted), 'Toggle sound (M)');
        this.sound.position.set(1880, 38);
        const log = new IconButton('scroll', 22, onToggleLog, 'Toggle chronicle (L)');
        log.position.set(1826, 38);
        this.unsubscribe = audio.onMuteChange((muted) => this.sound.setGlyph(muted ? 'muted' : 'sound'));
        this.addChild(shade, this.round, this.host, this.caption, log, this.sound);
    }

    update(game: Game): void {
        this.round.text = `ROUND ${game.round}`;
        const host = game.players.find((player) => player.isHost);
        this.host.text = `Host · ${host?.name ?? '—'}`;
        this.caption.text = PHASE_CAPTION[game.phase];
    }

    override destroy(): void {
        this.unsubscribe();
        super.destroy({ children: true });
    }
}
