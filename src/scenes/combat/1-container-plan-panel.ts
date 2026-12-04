import { gsap } from "gsap";
import { Circle, Container, Graphics, Sprite, type Text } from "pixi.js";
import { ActionCard } from "../../entities/0-container-action-card";
import { ACTION_ICON, icon } from "../../game/8-assets-images";
import { disposeChildren } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { PLAYER_ACTIONS, actionById } from "../../modules/8-config";
import { playerById } from "../../modules/state";
import { type Game, type Player } from "../../modules/9-types";
import { Button } from "../../ui/3-button";
import { IconButton } from "../../ui/4-button-icon";
import { type DockPanel } from "./1-container-dock";

export interface PlanHandlers {
    selectAction(actionId: number): void;
    spendDie(dieId: number): void;
    /** Die first, then card: the panel sends both commands in the order the rules expect. */
    pairDieWithAction(dieId: number, actionId: number): void;
    moveQueue(index: number, dir: -1 | 1): void;
    lock(): void;
    hoverDie(dieId: number, hovered: boolean): void;
}

const DIE_Y = 976;
/** A die's outline is about 8% wider than its size; the socket leaves room for that and the hover swell. */
const DIE_SIZE = 104;
const SOCKET_RADIUS = 68;
const QUEUE_DIE_SIZE = 38;
const QUEUE_SOCKET_RADIUS = 24;
const CARD_WIDTH = 150;
const CARDS_X = 466;
const QUEUE_X = 1316;
const QUEUE_Y = 894;
const QUEUE_ROW = 52;
const QUEUE_ROW_HEIGHT = 44;

interface Socket {
    readonly dieId: number;
    readonly ring: Graphics;
    readonly glow: Graphics;
    readonly hit: Container;
}

//---------------------------------------------------------------------------

/** One acolyte's planning: dice on the left, action cards in the middle, the queue and lock on the right. */
export class PlanPanel extends Container implements DockPanel {
    readonly playerId: number;
    private readonly cards: ActionCard[];
    private readonly sockets: Socket[] = [];
    private readonly queue = new Container();
    private readonly hint: Text;
    private readonly lockButton: Button;
    private armedDie: number | null = null;
    private game: Game;

    constructor(
        game: Game,
        player: Player,
        private readonly handlers: PlanHandlers,
    ) {
        super();
        this.game = game;
        this.playerId = player.id;

        const nameX = player.isHost ? 92 : 52;
        if (player.isHost) {
            const crown = new Sprite(icon('host'));
            crown.setSize(34);
            crown.position.set(50, 852);
            this.addChild(crown);
        }
        const name = label(player.name, displayStyle(28, { fill: COLORS.ink, dropShadow: SHADOW }));
        name.position.set(nameX, 850);
        if (name.width > 360 - nameX + 52) name.scale.set((360 - nameX + 52) / name.width);
        const order = game.turnOrder.filter((id) => playerById(game, id).hp > 0);
        const position = order.indexOf(player.id) + 1;
        const step = label(order.length > 1 ? `Plans ${position} of ${order.length}` : 'Plans alone', uiStyle(15, { fill: COLORS.gold }));
        step.position.set(54, 888);
        this.hint = label('', uiStyle(15, { fill: COLORS.muted, wordWrap: true, wordWrapWidth: 380 }));
        this.hint.position.set(54, 1046);
        this.addChild(name, step, this.hint);

        player.dice.forEach((die, index) => {
            const { x, y } = PlanPanel.diceSlot(index);
            const glow = new Graphics().circle(x, y, SOCKET_RADIUS + 6).fill({ color: COLORS.goldBright, alpha: 0.28 });
            glow.blendMode = 'add';
            glow.alpha = 0;
            const ring = new Graphics()
                .circle(x, y, SOCKET_RADIUS)
                .fill({ color: 0x04050a, alpha: 0.75 })
                .circle(x, y, SOCKET_RADIUS)
                .stroke({ width: 2, color: COLORS.gold, alpha: 0.6 });
            const hit = new Container({ eventMode: 'static', cursor: 'pointer' });
            hit.hitArea = new Circle(x, y, SOCKET_RADIUS);
            hit.accessible = true;
            hit.accessibleType = 'button';
            hit.accessibleTitle = `Die showing ${die.face}`;
            hit.on('pointerover', () => handlers.hoverDie(die.id, true));
            hit.on('pointerout', () => handlers.hoverDie(die.id, false));
            hit.on('pointertap', () => this.clickDie(die.id));
            this.addChild(glow, ring, hit);
            this.sockets.push({ dieId: die.id, ring, glow, hit });
        });

        this.cards = PLAYER_ACTIONS.map((action, index) => {
            const card = new ActionCard(action, CARD_WIDTH, index + 1, (chosen) => this.clickCard(chosen.id));
            card.position.set(CARDS_X + index * (CARD_WIDTH + 18), 838);
            this.addChild(card);
            return card;
        });

        const queueTitle = label('QUEUE', displayStyle(17, { fill: COLORS.gold, letterSpacing: 3 }));
        queueTitle.position.set(QUEUE_X + 6, 852);
        const order2 = label('resolves top to bottom', uiStyle(14, { fill: COLORS.faint }));
        order2.position.set(QUEUE_X + 96, 855);
        this.lockButton = new Button({ text: 'Lock queue', width: 330, height: 62, variant: 'primary', icon: icon('locked'), onPress: () => handlers.lock() });
        this.lockButton.position.set(1556, 1004);
        this.addChild(queueTitle, order2, this.queue, this.lockButton);
    }

    /** Socket for the planner's die `index`, in design pixels. */
    static diceSlot(index: number): { x: number; y: number; size: number; } {
        return { x: 132 + index * 150, y: DIE_Y, size: DIE_SIZE };
    }

    /** Small die beside queue row `index`. */
    static queueSlot(index: number): { x: number; y: number; size: number; } {
        return { x: QUEUE_X + 30, y: QUEUE_Y + index * QUEUE_ROW + QUEUE_ROW_HEIGHT / 2, size: QUEUE_DIE_SIZE };
    }

    update(game: Game): void {
        this.game = game;
        const player = playerById(game, this.playerId);
        const interactive = game.phase === 'plan' && game.activePlayerId === player.id && !player.queueLocked;
        const unspent = player.dice.filter((die) => !die.spent);
        if (this.armedDie != null && !unspent.some((die) => die.id === this.armedDie)) this.armedDie = null;
        const armed = unspent.find((die) => die.id === this.armedDie) ?? null;
        const pending = game.pendingActionId != null ? actionById(game.pendingActionId) : null;

        for (const card of this.cards) {
            const affordable = armed ? armed.face >= card.action.tier : unspent.some((die) => die.face >= card.action.tier);
            card.setState({ selected: pending?.id === card.action.id, affordable, interactive });
        }

        for (const socket of this.sockets) {
            const die = player.dice.find((candidate) => candidate.id === socket.dieId);
            const available = Boolean(die && !die.spent) && interactive;
            socket.hit.eventMode = available ? 'static' : 'none';
            socket.ring.alpha = die?.spent ? 0.35 : 1;
            const valid = available && die && (pending ? die.face >= pending.tier : armed?.id === die.id);
            gsap.killTweensOf(socket.glow);
            if (valid) {
                socket.glow.alpha = 0.5;
                gsap.to(socket.glow, { alpha: 1, duration: 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
            } else {
                gsap.to(socket.glow, { alpha: 0, duration: 0.2 });
            }
        }

        this.drawQueue(player, interactive);
        const lost = unspent.length;
        this.lockButton.setText(lost === 0 ? 'Lock queue' : `Lock · ${lost} ${lost === 1 ? 'die' : 'dice'} lost`);
        this.lockButton.setEnabled(interactive);
        this.hint.text = this.hintFor(player, pending?.name ?? null, pending?.tier ?? 0, armed?.face ?? null);
    }

    primary(): void {
        this.lockButton.press();
    }

    hotkey(key: string): void {
        const index = Number(key) - 1;
        this.cards[index]?.press();
    }

    private clickDie(dieId: number): void {
        if (this.game.pendingActionId != null) {
            this.handlers.spendDie(dieId);
            return;
        }
        this.armedDie = this.armedDie === dieId ? null : dieId;
        this.update(this.game);
    }

    private clickCard(actionId: number): void {
        if (this.armedDie != null) {
            const dieId = this.armedDie;
            this.armedDie = null;
            this.handlers.pairDieWithAction(dieId, actionId);
            return;
        }
        this.handlers.selectAction(actionId);
    }

    private hintFor(player: Player, pendingName: string | null, tier: number, armedFace: number | null): string {
        if (player.dice.every((die) => die.spent)) return 'Every die is queued. Lock when the order is right.';
        if (armedFace != null) return `Die ${armedFace} in hand: choose a card it can pay for.`;
        if (pendingName) {
            const any = player.dice.some((die) => !die.spent && die.face >= tier);
            return any ? `${pendingName}: choose a die of ${tier} or more.` : `No die reaches ${tier}. Choose another card.`;
        }
        return 'Choose a card, then a die — or a die, then a card.';
    }

    private drawQueue(player: Player, interactive: boolean): void {
        disposeChildren(this.queue);
        if (player.queue.length === 0) {
            const empty = label('Nothing queued yet.', uiStyle(16, { fill: COLORS.faint }));
            empty.position.set(QUEUE_X + 8, QUEUE_Y + 10);
            this.queue.addChild(empty);
            return;
        }
        player.queue.forEach((entry, index) => {
            const row = new Container();
            row.position.set(QUEUE_X, QUEUE_Y + index * QUEUE_ROW);
            const mid = QUEUE_ROW_HEIGHT / 2;
            const back = new Graphics()
                .roundRect(0, 0, 548, QUEUE_ROW_HEIGHT, 10)
                .fill({ color: 0x0b0e18, alpha: 0.9 })
                .roundRect(0, 0, 548, QUEUE_ROW_HEIGHT, 10)
                .stroke({ width: 1, color: COLORS.gold, alpha: 0.3 });
            const socket = new Graphics()
                .circle(30, mid, QUEUE_SOCKET_RADIUS)
                .fill({ color: 0x04050a })
                .circle(30, mid, QUEUE_SOCKET_RADIUS)
                .stroke({ width: 1.5, color: COLORS.gold, alpha: 0.45 });
            const action = actionById(entry.actionId);
            const glyph = new Sprite(icon(ACTION_ICON[action.kind]));
            glyph.anchor.set(0.5);
            glyph.setSize(34);
            glyph.position.set(80, mid + 1);
            const name = label(`${index + 1}. ${entry.name}`, displayStyle(18, { fill: COLORS.ink }), 0, 0.5);
            name.position.set(104, mid + 1);
            const detail = label(`die ${entry.face}`, uiStyle(15, { fill: COLORS.muted }), 0, 0.5);
            detail.position.set(104 + name.width + 12, mid + 1);
            const up = new IconButton('up', 16, () => this.handlers.moveQueue(index, -1), `Move ${entry.name} earlier`);
            up.position.set(480, mid);
            up.setEnabled(interactive && index > 0);
            const down = new IconButton('down', 16, () => this.handlers.moveQueue(index, 1), `Move ${entry.name} later`);
            down.position.set(520, mid);
            down.setEnabled(interactive && index < player.queue.length - 1);
            row.addChild(back, socket, glyph, name, detail, up, down);
            this.queue.addChild(row);
        });
    }
}
