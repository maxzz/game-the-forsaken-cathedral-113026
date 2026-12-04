import { gsap } from "gsap";
import { Container, Graphics, Sprite } from "pixi.js";
import { icon } from "../../game/8-assets-images";
import { disposeChildren } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../../game/theme";
import { type Game, type OpponentPlan } from "../../modules/9-types";

const X = 1032;
const Y = 232;
const WIDTH = 350;
const HEADER = 44;
const ROW = 80;
const DIE_X = 54;
/** A die's outline is about 8% wider than its size; the socket leaves room for that and the resolve pulse. */
const DIE_SIZE = 54;
const SOCKET_RADIUS = 38;
const TEXT_X = 150;

interface Row {
    readonly view: Container;
    readonly socket: Graphics;
}

//---------------------------------------------------------------------------

/** The warden's preparation, shown in the open before anyone locks. */
export class IntentPanel extends Container {
    private plan: OpponentPlan | null = null;
    private rows: Row[] = [];
    private readonly back = new Graphics();
    private readonly body = new Container();
    private current: number | null = null;

    constructor() {
        super();
        this.position.set(X, Y);
        const title = label('THE WARDEN PREPARES', displayStyle(14, { fill: COLORS.gold, letterSpacing: 3, dropShadow: SHADOW }));
        title.position.set(18, 14);
        this.addChild(this.back, title, this.body);
        this.visible = false;
    }

    /** Where die `index` of the warden's pool rests, in design pixels. */
    static dieHome(index: number): { x: number; y: number; size: number; } {
        return { x: X + DIE_X, y: Y + HEADER + ROW * index + ROW / 2, size: DIE_SIZE };
    }

    update(game: Game, done: ReadonlySet<number>): void {
        const plan = game.opponentPlan;
        const visible = Boolean(plan) && (game.phase === 'plan' || game.phase === 'confirm' || game.phase === 'resolve');
        if (visible !== this.visible) {
            this.visible = visible;
            if (visible) gsap.fromTo(this, { alpha: 0, x: X + 30 }, { alpha: 1, x: X, duration: 0.35, ease: 'power2.out' });
        }
        if (!plan) return;
        if (plan !== this.plan) this.build(game, plan);
        this.rows.forEach((row, index) => {
            row.view.alpha = done.has(index) ? 0.38 : 1;
        });
    }

    setCurrent(index: number | null): void {
        if (this.current === index) return;
        this.current = index;
        this.rows.forEach((row, rowIndex) => {
            const on = rowIndex === index;
            row.socket.tint = on ? COLORS.goldBright : 0xffffff;
            gsap.to(row.view, { x: on ? 8 : 0, duration: 0.2 });
        });
    }

    private build(game: Game, plan: OpponentPlan): void {
        this.plan = plan;
        this.current = null;
        disposeChildren(this.body);
        this.rows = plan.faces.map((face, index) => {
            const view = new Container();
            view.y = HEADER + ROW * index;
            const socket = new Graphics()
                .circle(DIE_X, ROW / 2, SOCKET_RADIUS)
                .fill({ color: 0x05060a, alpha: 0.85 })
                .circle(DIE_X, ROW / 2, SOCKET_RADIUS)
                .stroke({ width: 1.5, color: COLORS.gold, alpha: 0.6 });
            const card = plan.cards[index];
            const held = !card;
            const glyph = new Sprite(icon(held ? 'guard' : card.primary && card.name === 'Crush' ? 'crush' : 'attack'));
            glyph.anchor.set(0.5);
            glyph.setSize(40);
            glyph.position.set(TEXT_X - 32, ROW / 2);
            const target = card ? game.players.find((player) => player.id === card.targetId) : undefined;
            const title = label(
                held ? `Guard ${face}` : `${card.name} ${card.damage}`,
                displayStyle(20, { fill: held ? COLORS.guard : card.primary ? 0xffc2b4 : COLORS.ink, dropShadow: SHADOW }),
            );
            title.position.set(TEXT_X, ROW / 2 - 24);
            const detail = label(
                held ? 'Held die · the warden’s own guard' : `${card.primary ? 'Primary' : 'Follow-up'} → ${target?.name ?? 'nobody'}`,
                uiStyle(15, { fill: COLORS.muted }),
            );
            detail.position.set(TEXT_X + 1, ROW / 2 + 2);
            view.addChild(socket, glyph, title, detail);
            this.body.addChild(view);
            gsap.from(view, { alpha: 0, x: 20, duration: 0.3, delay: 0.15 + index * 0.08 });
            return { view, socket };
        });
        const height = HEADER + ROW * plan.faces.length + 10;
        this.back
            .clear()
            .roundRect(0, 0, WIDTH, height, 14)
            .fill({ color: 0x080a12, alpha: 0.82 })
            .roundRect(0, 0, WIDTH, height, 14)
            .stroke({ width: 1, color: COLORS.gold, alpha: 0.4 });
    }
}
