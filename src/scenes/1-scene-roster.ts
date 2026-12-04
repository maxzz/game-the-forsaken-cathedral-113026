import { gsap } from "gsap";
import { Container, Graphics, Sprite, TilingSprite } from "pixi.js";
import { DustMotes } from "../entities/0-container-dust-motes";
import { icon, texture } from "../game/8-assets-images";
import { dispose, disposeChildren, reducedMotion } from "../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../game/theme";
import { type AppState, type Command } from "../modules/9-types";
import { Button } from "../ui/3-button";
import { IconButton } from "../ui/4-button-icon";
import { Panel } from "../ui/1-panel";
import { TextField } from "../ui/5-text-field";
import { fogTexture, vignetteTexture } from "../ui/7-soft-textures";
import { type Scene, type SceneContext } from "./9-scene";

const ROSTER = { x: 236, y: 352, width: 720, height: 560 };
const RULES = { x: 986, y: 352, width: 700, height: 560 };
const ROW_TOP = ROSTER.y + 178;
const ROW_HEIGHT = 74;
const MAX_PLAYERS = 4;
const ROMAN = ['I', 'II', 'III', 'IV'];

const RULES_TEXT = [
    'The host is the first registered acolyte and confirms the turn order every round.',
    'A locked queue stays locked. Unspent dice are lost.',
    'The warden prepares in the open. Its first die is the primary action.',
    'A held die becomes the warden’s own guard.',
    'Invalidated blows fall back: Brace for an acolyte, a new target for the warden.',
    'The nave is won when the warden falls. If both sides fall together, victory holds.',
    'Defeat was left open in the design. Here, a fallen party ends the campaign.',
];

//---------------------------------------------------------------------------

/** Registration: one to four names, the first is the host, the roster locks at the start. */
export class RosterScene implements Scene {
    readonly view = new Container();
    private readonly rows = new Container();
    private readonly fields: TextField[] = [];
    private readonly fog: TilingSprite;
    private readonly dust = new DustMotes({ x: 0, y: 200, width: 1920, height: 880 }, 70, 0xc8d4ff);
    private readonly addButton: Button;
    private readonly beginButton: Button;

    constructor(
        private readonly context: SceneContext,
        state: AppState,
    ) {
        const background = new Sprite(texture('location'));
        const cover = Math.max(1920 / background.texture.width, 1080 / background.texture.height);
        background.anchor.set(0.5);
        background.position.set(960, 540);
        background.scale.set(cover);
        if (!reducedMotion()) gsap.to(background.scale, { x: cover * 1.07, y: cover * 1.07, duration: 40, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        this.fog = new TilingSprite({ texture: fogTexture(), width: 1920, height: 520 });
        this.fog.position.set(0, 600);
        this.fog.tileScale.set(2);
        this.fog.alpha = 0.7;
        const veil = new Graphics().rect(0, 0, 1920, 1080).fill({ color: 0x04050c, alpha: 0.28 });
        const vignette = new Sprite(vignetteTexture());
        vignette.setSize(1920, 1080);

        const logo = new Sprite(texture('logo'));
        logo.anchor.set(0.5, 0);
        logo.scale.set(740 / logo.texture.width);
        logo.position.set(960, 14);
        if (!reducedMotion()) gsap.to(logo, { y: 22, duration: 3.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });

        const roster = new Panel({ width: ROSTER.width, height: ROSTER.height, title: 'The acolytes', scale: 0.3 });
        roster.position.set(ROSTER.x, ROSTER.y);
        const lede = label(
            'One screen, one to four acolytes, one nave. The first name is the host. The roster locks when the encounter begins.',
            uiStyle(18, { fill: COLORS.muted, wordWrap: true, wordWrapWidth: ROSTER.width - 90 }),
        );
        lede.position.set(ROSTER.x + 45, ROSTER.y + roster.contentTop);

        const rules = new Panel({ width: RULES.width, height: RULES.height, title: 'Rules this fight is testing', scale: 0.3 });
        rules.position.set(RULES.x, RULES.y);
        const ruleTexts = RULES_TEXT.map((rule) =>
            label(rule, uiStyle(18, { fill: COLORS.ink, wordWrap: true, wordWrapWidth: RULES.width - 120, lineHeight: 25 })),
        );
        const rulesTop = rules.contentTop + 4;
        const rulesSpace = RULES.height - 44 - rulesTop;
        const textHeight = ruleTexts.reduce((sum, text) => sum + text.height, 0);
        const gap = Math.min(40, (rulesSpace - textHeight) / (ruleTexts.length - 1));
        let y = rulesTop;
        ruleTexts.forEach((text, index) => {
            const bullet = new Graphics().moveTo(0, -5).lineTo(5, 0).lineTo(0, 5).lineTo(-5, 0).closePath().fill({ color: COLORS.gold });
            bullet.position.set(52, y + 13);
            text.position.set(70, y);
            rules.addChild(bullet, text);
            y += text.height + gap;
            if (index < ruleTexts.length - 1) {
                const divider = new Graphics()
                    .moveTo(70, y - gap / 2)
                    .lineTo(RULES.width - 50, y - gap / 2)
                    .stroke({ color: COLORS.goldDeep, alpha: 0.35, width: 1 });
                rules.addChild(divider);
            }
        });

        this.addButton = new Button({ text: 'Add acolyte', width: 250, height: 62, icon: icon('attack'), onPress: () => this.send({ type: 'add-player', names: this.readNames() }) });
        this.addButton.position.set(ROSTER.x + 44, ROSTER.y + ROSTER.height - 98);
        this.beginButton = new Button({ text: 'Begin encounter', width: 340, height: 76, variant: 'primary', onPress: () => this.begin() });
        this.beginButton.position.set(ROSTER.x + ROSTER.width - 44 - 340, ROSTER.y + ROSTER.height - 105);

        const footer = label('Enter — begin   ·   M — sound   ·   working title, local prototype', uiStyle(15, { fill: COLORS.faint, dropShadow: SHADOW }), 0.5, 0);
        footer.position.set(960, 1030);

        this.view.addChild(background, this.fog, veil, this.dust, vignette, logo, roster, rules, lede, this.rows, this.addButton, this.beginButton, footer);
        gsap.from(rules, { alpha: 0, y: '+=30', duration: 0.7, delay: 0.12, ease: 'power3.out' });

        if (state.screen === 'roster') this.renderRows(state.names, null);
    }

    onState(next: AppState, previous: AppState, command: Command): void {
        if (next.screen !== 'roster') return;
        const grew = previous.screen === 'roster' && next.names.length > previous.names.length;
        const focus = command.type === 'add-player' && grew ? next.names.length - 1 : null;
        this.renderRows(next.names, focus);
    }

    tick(seconds: number): void {
        this.fog.tilePosition.x += seconds * 14;
        this.dust.tick(seconds);
    }

    primary(): void {
        this.beginButton.press();
    }

    hotkey(): void { }

    setPointer(): void { }

    destroy(): void {
        for (const field of this.fields) field.destroy();
        this.fields.length = 0;
        dispose(this.view);
    }

    private begin(): void {
        this.send({ type: 'begin', names: this.readNames() });
    }

    private send(command: Command): void {
        this.context.store.dispatch(command);
    }

    private readNames(): string[] {
        return this.fields.map((field) => field.value);
    }

    private renderRows(names: readonly string[], focus: number | null): void {
        for (const field of this.fields) field.destroy();
        this.fields.length = 0;
        disposeChildren(this.rows);
        names.forEach((name, index) => {
            const top = ROW_TOP + index * ROW_HEIGHT;
            const host = index === 0;
            const badge = host ? new Sprite(icon('host')) : new Sprite(icon('attack'));
            badge.anchor.set(0.5);
            badge.setSize(46);
            badge.position.set(ROSTER.x + 72, top + 27);
            const role = label(host ? 'HOST' : `ACOLYTE ${ROMAN[index]}`, displayStyle(12, { fill: COLORS.gold, letterSpacing: 2 }), 0.5, 0);
            role.position.set(ROSTER.x + 72, top + 52);
            const socket = new Graphics()
                .roundRect(ROSTER.x + 120, top, 380, 54, 10)
                .fill({ color: 0x05070d, alpha: 0.9 })
                .roundRect(ROSTER.x + 120, top, 380, 54, 10)
                .stroke({ width: 1.5, color: COLORS.gold, alpha: 0.55 });
            const field = new TextField(this.context.overlay, this.context.viewport, {
                value: name,
                maxLength: 24,
                ariaLabel: `Name ${index + 1}`,
                onEnter: () => this.begin(),
            });
            field.place(ROSTER.x + 122, top + 2, 376, 50);
            this.fields.push(field);
            const up = new IconButton('up', 18, () => this.send({ type: 'move-roster', names: this.readNames(), index, dir: -1 }), 'Move up');
            up.position.set(ROSTER.x + 536, top + 27);
            up.setEnabled(index > 0);
            const down = new IconButton('down', 18, () => this.send({ type: 'move-roster', names: this.readNames(), index, dir: 1 }), 'Move down');
            down.position.set(ROSTER.x + 580, top + 27);
            down.setEnabled(index < names.length - 1);
            const remove = new IconButton('remove', 18, () => this.send({ type: 'remove-player', names: this.readNames(), index }), 'Remove');
            remove.position.set(ROSTER.x + 634, top + 27);
            remove.setEnabled(names.length > 1);
            this.rows.addChild(socket, badge, role, up, down, remove);
        });
        this.addButton.setEnabled(names.length < MAX_PLAYERS);
        if (focus != null) this.fields[focus]?.focus();
    }
}
