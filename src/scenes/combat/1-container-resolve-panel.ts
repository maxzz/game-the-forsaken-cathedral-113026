import { Container, Graphics, type Text } from "pixi.js";
import { disposeChildren } from "../../game/motion";
import { COLORS, displayStyle, label, uiStyle } from "../../game/theme";
import { describeStep } from "../../modules/combat";
import { type Game } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { type DockPanel } from "./1-container-dock";

export interface ResolveHandlers {
    next(): void;
    round(): void;
}

const CHIP_WIDTH = 344;
const CHIP_HEIGHT = 40;
const COLUMNS = 4;

//---------------------------------------------------------------------------

/** Every step of the round as a chip; the current one is lit, finished ones fade. */
export class ResolvePanel extends Container implements DockPanel {
    private readonly chips = new Container();
    private readonly nextButton: Button;
    private readonly roundButton: Button;
    private readonly upcoming: Text;
    private busy = false;

    constructor(handlers: ResolveHandlers) {
        super();
        const title = label('RESOLUTION', displayStyle(17, { fill: COLORS.gold, letterSpacing: 3 }));
        title.position.set(56, 852);
        this.upcoming = label('', uiStyle(16, { fill: COLORS.ink }));
        this.upcoming.position.set(230, 854);
        this.nextButton = new Button({ text: 'Resolve next', width: 340, height: 72, variant: 'primary', onPress: () => handlers.next() });
        this.nextButton.position.set(1546, 880);
        this.roundButton = new Button({ text: 'Resolve the round', width: 340, height: 58, onPress: () => handlers.round() });
        this.roundButton.position.set(1546, 972);
        this.addChild(title, this.upcoming, this.chips, this.nextButton, this.roundButton);
    }

    setBusy(busy: boolean): void {
        this.busy = busy;
        this.nextButton.setEnabled(!busy);
        this.roundButton.setEnabled(!busy);
    }

    update(game: Game): void {
        disposeChildren(this.chips);
        game.steps.forEach((step, index) => {
            const done = index < game.stepIndex;
            const current = index === game.stepIndex;
            const chip = new Container();
            chip.position.set(50 + (index % COLUMNS) * (CHIP_WIDTH + 14), 890 + Math.floor(index / COLUMNS) * (CHIP_HEIGHT + 10));
            const foe = step.kind === 'opponent';
            const back = new Graphics()
                .roundRect(0, 0, CHIP_WIDTH, CHIP_HEIGHT, 10)
                .fill({ color: current ? 0x2a2210 : 0x0b0e18, alpha: 0.92 })
                .roundRect(0, 0, CHIP_WIDTH, CHIP_HEIGHT, 10)
                .stroke({ width: current ? 2 : 1, color: current ? COLORS.goldBright : foe ? 0x8a4a52 : COLORS.gold, alpha: current ? 1 : 0.35 });
            const mark = label(done ? '✓' : String(index + 1), displayStyle(15, { fill: done ? COLORS.heal : current ? COLORS.goldBright : COLORS.faint }), 0.5, 0.5);
            mark.position.set(20, 20);
            const text = label(describeStep(game, step), uiStyle(14, { fill: foe ? 0xffc9bd : COLORS.ink }));
            text.position.set(38, 11);
            if (text.width > CHIP_WIDTH - 48) text.scale.set((CHIP_WIDTH - 48) / text.width);
            chip.addChild(back, mark, text);
            chip.alpha = done ? 0.42 : 1;
            this.chips.addChild(chip);
        });
        const upcoming = game.steps[game.stepIndex];
        this.upcoming.text = upcoming ? `Next: ${describeStep(game, upcoming)}` : '';
        this.setBusy(this.busy);
    }

    primary(): void {
        this.nextButton.press();
    }

    hotkey(): void { }
}
