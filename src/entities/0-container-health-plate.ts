import { gsap } from "gsap";
import { Container, FillGradient, Graphics, Sprite, type Text } from "pixi.js";
import { icon } from "../game/8-assets-images";
import { disposeChildren } from "../game/motion";
import { COLORS, SHADOW, displayStyle, label, uiStyle } from "../game/theme";

export interface PlateState {
    readonly hp: number;
    readonly maxHp: number;
    readonly block: number;
    readonly active: boolean;
    readonly locked: boolean;
}

export interface Threat {
    readonly damage: number;
    readonly primary: boolean;
}

const PAD = 12;
const BAR_Y = 38;
const BAR_HEIGHT = 18;
const GUARD_ICON = 26;

//---------------------------------------------------------------------------

/**
 * Name, health and guard above a fighter's head. The warden's aimed blows hang under the
 * plate and show on the bar as the health they would take, so the plate never reaches past its slot.
 */
export class HealthPlate extends Container {
    readonly plateWidth: number;
    readonly plateHeight = 66;
    private readonly back = new Graphics();
    private readonly ghost = new Graphics();
    private readonly fill = new Graphics();
    private readonly incomingBar = new Graphics();
    private readonly title: Text;
    private readonly titleX: number;
    private readonly titleSize: number;
    private readonly hpText: Text;
    private readonly guard = new Container();
    private readonly guardIcon: Sprite;
    private readonly guardText: Text;
    private readonly lock: Sprite;
    private readonly skull: Sprite;
    private readonly threats = new Container();
    private readonly gradient: FillGradient;
    private shownRatio = 1;
    private ghostRatio = 1;
    private shownBlock = 0;
    private maxHp = 1;
    private incoming = 0;
    private incomingPulse: gsap.core.Tween | null = null;
    private active = false;
    private threatKey = '';

    constructor(name: string, foe: boolean, host: boolean, width = foe ? 270 : 196) {
        super();
        this.plateWidth = width;
        this.pivot.set(width / 2, this.plateHeight);
        this.gradient = new FillGradient({
            type: 'linear',
            start: { x: 0, y: 0 },
            end: { x: 0, y: 1 },
            colorStops: foe
                ? [
                    { offset: 0, color: 0xb3a8f0 },
                    { offset: 1, color: 0x4d3d92 },
                ]
                : [
                    { offset: 0, color: 0xe86a5e },
                    { offset: 1, color: 0x7d2323 },
                ],
            textureSpace: 'local',
        });

        let titleX = PAD;
        if (host) {
            const crown = new Sprite(icon('host'));
            crown.setSize(24);
            crown.position.set(8, 7);
            this.addChild(crown);
            titleX = 36;
        }
        this.titleX = titleX;
        this.titleSize = foe ? 22 : 18;
        this.title = label(name, displayStyle(this.titleSize, { fill: COLORS.ink, dropShadow: SHADOW }), 0, 0.5);
        this.title.position.set(titleX, 20);

        this.hpText = label('', uiStyle(13, { fill: 0xffffff, fontWeight: '700', stroke: { color: 0x000000, width: 3 } }), 0.5, 0.5);
        this.hpText.position.set(width / 2, BAR_Y + BAR_HEIGHT / 2 + 1);

        this.guardIcon = new Sprite(icon('guard'));
        this.guardIcon.anchor.set(1, 0.5);
        this.guardIcon.setSize(GUARD_ICON);
        this.guardText = label('', displayStyle(17, { fill: COLORS.guard, stroke: { color: 0x000000, width: 3 } }), 1, 0.5);
        this.guard.addChild(this.guardIcon, this.guardText);
        this.guard.position.set(width - PAD + 2, 20);
        this.guard.visible = false;

        this.lock = new Sprite(icon('locked'));
        this.lock.anchor.set(0.5);
        this.lock.setSize(26);
        this.lock.position.set(width - 4, 2);
        this.lock.visible = false;

        this.skull = new Sprite(icon('fallen'));
        this.skull.anchor.set(0.5);
        this.skull.setSize(40);
        this.skull.position.set(width / 2, -6);
        this.skull.visible = false;

        this.threats.position.set(width / 2, this.plateHeight + 4);
        this.incomingBar.alpha = 0.8;
        this.addChild(this.back, this.ghost, this.fill, this.incomingBar, this.title, this.hpText, this.guard, this.lock, this.skull, this.threats);
        this.drawBack();
        this.fitTitle();
    }

    /** Local point above the plate where this fighter's small dice line up. */
    diceRowY(): number {
        return -32;
    }

    update(state: PlateState, animate: boolean): void {
        this.maxHp = Math.max(1, state.maxHp);
        const ratio = state.maxHp <= 0 ? 0 : Math.max(0, Math.min(1, state.hp / state.maxHp));
        this.hpText.text = `${state.hp} / ${state.maxHp}`;
        if (ratio !== this.shownRatio) {
            const from = this.shownRatio;
            this.shownRatio = ratio;
            if (animate) {
                const view = { ratio: from };
                gsap.to(view, { ratio, duration: 0.35, ease: 'power2.out', onUpdate: () => this.drawBar(view.ratio, this.ghostRatio) });
                const trail = { ratio: this.ghostRatio };
                gsap.to(trail, {
                    ratio,
                    duration: 0.8,
                    delay: 0.45,
                    ease: 'power2.inOut',
                    onUpdate: () => {
                        this.ghostRatio = trail.ratio;
                        this.drawBar(this.shownRatio, trail.ratio);
                    },
                });
            } else {
                this.ghostRatio = ratio;
            }
        }
        if (!animate) this.ghostRatio = ratio;
        this.drawBar(this.shownRatio, Math.max(this.ghostRatio, this.shownRatio));

        if (state.block !== this.shownBlock) {
            this.shownBlock = state.block;
            this.guard.visible = state.block > 0;
            this.guardText.text = String(state.block);
            this.guardIcon.x = -this.guardText.width - 3;
            this.fitTitle();
            if (animate && state.block > 0) gsap.fromTo(this.guard.scale, { x: 1.5, y: 1.5 }, { x: 1, y: 1, duration: 0.35, ease: 'back.out(3)' });
        }
        this.lock.visible = state.locked && state.hp > 0;
        const fallen = state.hp <= 0;
        if (fallen !== this.skull.visible) {
            this.skull.visible = fallen;
            this.alpha = fallen ? 0.7 : 1;
            if (fallen && animate) gsap.fromTo(this.skull.scale, { x: 0, y: 0 }, { x: this.skull.scale.x, y: this.skull.scale.y, duration: 0.4, ease: 'back.out(2)' });
        }
        if (state.active !== this.active) {
            this.active = state.active;
            this.drawBack();
        }
    }

    setThreats(threats: readonly Threat[]): void {
        const key = threats.map((threat) => `${threat.damage}${threat.primary ? '!' : ''}`).join(' ');
        if (key === this.threatKey) return;
        this.threatKey = key;
        disposeChildren(this.threats);
        const pills = threats.map((threat) => {
            const pill = new Container();
            const mark = new Sprite(icon(threat.primary ? 'crush' : 'attack'));
            mark.anchor.set(0.5);
            mark.setSize(24);
            const amount = label(String(threat.damage), displayStyle(17, { fill: 0xffd2c8 }), 0, 0.5);
            const width = 40 + amount.width;
            mark.position.set(17, 0);
            amount.position.set(30, 1);
            const badge = new Graphics()
                .roundRect(0, -14, width, 28, 14)
                .fill({ color: threat.primary ? 0x4a1414 : 0x2a1420, alpha: 0.95 })
                .roundRect(0, -14, width, 28, 14)
                .stroke({ width: 1.5, color: threat.primary ? COLORS.blood : 0xa05a6a });
            pill.addChild(badge, mark, amount);
            return { pill, width };
        });
        const gap = 6;
        let x = -(pills.reduce((sum, { width }) => sum + width, 0) + gap * (pills.length - 1)) / 2;
        pills.forEach(({ pill, width }, index) => {
            pill.x = x;
            x += width + gap;
            this.threats.addChild(pill);
            gsap.from(pill, { alpha: 0, y: -10, duration: 0.3, delay: index * 0.08, ease: 'power2.out' });
        });

        this.incoming = threats.reduce((sum, threat) => sum + threat.damage, 0);
        this.incomingPulse?.kill();
        this.incomingPulse = null;
        if (this.incoming > 0) {
            this.incomingBar.alpha = 0.85;
            this.incomingPulse = gsap.to(this.incomingBar, { alpha: 0.3, duration: 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        }
        this.drawBar(this.shownRatio, Math.max(this.ghostRatio, this.shownRatio));
    }

    /** Shrinks the name so it never runs under the guard badge or past the plate. */
    private fitTitle(): void {
        const reserve = this.guard.visible ? this.guardText.width + GUARD_ICON + 9 : 0;
        const room = this.plateWidth - this.titleX - PAD - reserve;
        this.title.scale.set(1);
        if (this.title.width > room) this.title.scale.set(room / this.title.width);
    }

    private drawBack(): void {
        const width = this.plateWidth;
        this.back
            .clear()
            .roundRect(0, 0, width, this.plateHeight, 12)
            .fill({ color: 0x0a0d16, alpha: 0.9 })
            .roundRect(0, 0, width, this.plateHeight, 12)
            .stroke({ width: this.active ? 2.5 : 1.5, color: this.active ? COLORS.goldBright : COLORS.gold, alpha: this.active ? 1 : 0.5 });
    }

    private drawBar(ratio: number, ghost: number): void {
        if (this.destroyed) return;
        const x = PAD;
        const y = BAR_Y;
        const width = this.plateWidth - PAD * 2;
        const radius = BAR_HEIGHT / 2;
        this.ghost.clear().roundRect(x, y, width, BAR_HEIGHT, radius).fill({ color: 0x1f171c });
        if (ghost > ratio) this.ghost.roundRect(x, y, width * ghost, BAR_HEIGHT, radius).fill({ color: 0xffe6c8, alpha: 0.55 });
        this.fill.clear();
        if (ratio > 0) {
            this.fill.roundRect(x, y, Math.max(BAR_HEIGHT, width * ratio), BAR_HEIGHT, radius).fill(this.gradient);
            this.fill.roundRect(x + 4, y + 2, Math.max(0, width * ratio - 8), 4, 2).fill({ color: 0xffffff, alpha: 0.22 });
        }
        this.incomingBar.clear();
        if (this.incoming > 0 && ratio > 0) {
            const from = Math.max(0, ratio - this.incoming / this.maxHp);
            const left = x + width * from;
            const span = Math.max(4, width * (ratio - from));
            this.incomingBar.roundRect(left, y, span, BAR_HEIGHT, Math.min(radius, span / 2)).fill({ color: 0xfff0dc });
        }
    }
}
