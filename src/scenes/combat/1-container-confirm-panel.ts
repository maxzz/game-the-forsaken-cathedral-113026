import { Container, Graphics, Sprite } from "pixi.js";
import { ACTION_ICON, icon } from "../../game/8-assets-images";
import { disposeChildren } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { buildSteps, describeStep } from "../../modules/combat";
import { actionById } from "../../modules/8-config";
import { hostOf, playerById } from "../../modules/state";
import { type Game } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { IconButton } from "../../ui/4-button-icon";
import { type DockPanel } from "./1-container-dock";

export interface ConfirmHandlers {
    moveTurn(index: number, dir: -1 | 1): void;
    confirm(): void;
}

//---------------------------------------------------------------------------

/** The host sets who acts first this round, with a preview of every blow in order. */
export class ConfirmPanel extends Container implements DockPanel {
    private readonly rows = new Container();
    private readonly preview = new Container();
    private readonly confirmButton: Button;

    constructor(
        game: Game,
        private readonly handlers: ConfirmHandlers,
    ) {
        super();
        const title = label('TURN ORDER', displayStyle(17, { fill: COLORS.gold, letterSpacing: 3 }));
        title.position.set(56, 852);
        const who = label(`${hostOf(game).name} confirms for everyone`, uiStyle(15, { fill: COLORS.faint }));
        who.position.set(214, 855);
        const previewTitle = label('IF CONFIRMED', displayStyle(17, { fill: COLORS.gold, letterSpacing: 3 }));
        previewTitle.position.set(930, 852);
        this.confirmButton = new Button({ text: 'Confirm order', width: 330, height: 76, variant: 'primary', onPress: () => handlers.confirm() });
        this.confirmButton.position.set(1556, 912);
        const note = label('The order is fixed once confirmed.', uiStyle(15, { fill: COLORS.faint }), 0.5, 0);
        note.position.set(1721, 1000);
        this.addChild(title, who, previewTitle, this.rows, this.preview, this.confirmButton, note);
    }

    update(game: Game): void {
        disposeChildren(this.rows);
        game.turnOrder.forEach((id, index) => {
            const player = playerById(game, id);
            const row = new Container();
            row.position.set(50, 890 + index * 46);
            const back = new Graphics()
                .roundRect(0, 0, 840, 40, 10)
                .fill({ color: 0x0b0e18, alpha: 0.9 })
                .roundRect(0, 0, 840, 40, 10)
                .stroke({ width: 1, color: COLORS.gold, alpha: 0.3 });
            const number = label(String(index + 1), displayStyle(18, { fill: COLORS.gold }), 0.5, 0.5);
            number.position.set(22, 20);
            const name = label(player.name, displayStyle(18, { fill: COLORS.ink, dropShadow: SHADOW }));
            name.position.set(46, 9);
            row.addChild(back, number, name);
            let x = 60 + Math.max(150, name.width);
            if (player.queue.length === 0) {
                const none = label('no actions', uiStyle(15, { fill: COLORS.faint }));
                none.position.set(x, 11);
                row.addChild(none);
            }
            for (const entry of player.queue) {
                const glyph = new Sprite(icon(ACTION_ICON[actionById(entry.actionId).kind]));
                glyph.setSize(28);
                glyph.position.set(x, 6);
                const text = label(`${entry.name} ${entry.face}`, uiStyle(16, { fill: COLORS.ink }));
                text.position.set(x + 32, 10);
                row.addChild(glyph, text);
                x += 32 + text.width + 22;
            }
            const up = new IconButton('up', 15, () => this.handlers.moveTurn(index, -1), `Move ${player.name} earlier`);
            up.position.set(780, 20);
            up.setEnabled(index > 0);
            const down = new IconButton('down', 15, () => this.handlers.moveTurn(index, 1), `Move ${player.name} later`);
            down.position.set(818, 20);
            down.setEnabled(index < game.turnOrder.length - 1);
            row.addChild(up, down);
            this.rows.addChild(row);
        });

        disposeChildren(this.preview);
        const steps = buildSteps(game);
        const columns = steps.length > 6 ? 2 : 1;
        const perColumn = Math.ceil(steps.length / columns);
        steps.forEach((step, index) => {
            const column = Math.floor(index / perColumn);
            const row = index % perColumn;
            const text = label(`${index + 1}. ${describeStep(game, step)}`, uiStyle(14, { fill: step.kind === 'opponent' ? 0xffc9bd : COLORS.muted }));
            text.position.set(930 + column * 310, 888 + row * 26);
            if (text.width > 300) text.scale.set(300 / text.width);
            this.preview.addChild(text);
        });
    }

    primary(): void {
        this.confirmButton.press();
    }

    hotkey(): void { }
}
