import { Container, type Text } from "pixi.js";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { type Game } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { type DockPanel } from "./1-container-dock";

//---------------------------------------------------------------------------

/** Start of a round: one button throws every die at once, the warden's included. */
export class RollPanel extends Container implements DockPanel {
    private readonly title: Text;
    private readonly roll: Button;

    constructor(onRoll: () => void) {
        super();
        this.title = label('', displayStyle(30, { fill: COLORS.gold, letterSpacing: 6, dropShadow: SHADOW }), 0.5, 0);
        this.title.position.set(960, 852);
        const caption = label('Every acolyte and the warden throw together. The warden’s dice stay in the open.', uiStyle(19, { fill: COLORS.muted }), 0.5, 0);
        caption.position.set(960, 898);
        this.roll = new Button({ text: 'Roll the dice', width: 440, height: 86, variant: 'primary', onPress: onRoll });
        this.roll.position.set(960 - 220, 948);
        this.addChild(this.title, caption, this.roll);
    }

    update(game: Game): void {
        this.title.text = `ROUND ${game.round}`;
    }

    primary(): void {
        this.roll.press();
    }

    hotkey(): void { }
}
