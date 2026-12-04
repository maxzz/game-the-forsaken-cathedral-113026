import { gsap } from "gsap";
import { type Container } from "pixi.js";
import { type DieHome, type DieSpec, type DiceWorld } from "../../dice/0-world-dice-world";
import { ACOLYTE_DICE_TRIM } from "../../entities/2-fighter-acolyte";
import { WARDEN_DICE_TRIM } from "../../entities/2-fighter-warden";
import { audio } from "../../game/8-assets-audio";
import { wait } from "../../game/motion";
import { COLORS, SHADOW, displayStyle, label } from "../../game/theme";
import { actionById } from "../../modules/8-config";
import { type Game } from "../../modules/9-types";
import { IntentPanel } from "./1-container-intent-panel";
import { PlanPanel } from "./1-container-plan-panel";

/** Where a fighter's small dice line up, supplied by the scene that owns the plates. */
export type PlateSlot = (playerId: number, index: number, count: number) => { x: number; y: number; size: number; };

//---------------------------------------------------------------------------

/**
 * Decides where every 3D die belongs for a given game state and moves it there.
 * The rules never see dice as objects; this maps their ids and faces onto the tray and the HUD.
 */
export class DiceDirector {
    private lastClack = 0;

    constructor(
        private readonly world: DiceWorld,
        private readonly plateSlot: PlateSlot,
    ) {
        world.onImpact = (strength) => {
            const now = performance.now();
            if (now - this.lastClack < 28) return;
            this.lastClack = now;
            audio.play('diceClack', { volume: 0.2 + strength * 0.8, rate: 0.85 + Math.random() * 0.35, pan: (Math.random() - 0.5) * 0.6 });
        };
    }

    static playerKey(dieId: number): string {
        return `p${dieId}`;
    }

    static wardenKey(round: number, index: number): string {
        return `w${round}-${index}`;
    }

    /** Throws this round's dice into the tray, names each group, then sends them to their places. */
    async throwRound(game: Game, labels: Container): Promise<void> {
        const specs = this.specs(game);
        audio.play('diceRoll', { volume: 0.35 });
        await this.world.throwDice(specs);
        const tags = this.ownerTags(game, labels);
        await wait(0.75);
        this.world.showTray(false);
        gsap.to(tags, { alpha: 0, duration: 0.3, onComplete: () => tags.forEach((tag) => tag.destroy()) });
        audio.play('whoosh', { volume: 0.5 });
        await this.sync(game, new Set(), 0.06);
    }

    /** Puts dice straight into place, for reduced motion. */
    place(game: Game): void {
        this.world.place(this.specs(game), this.homes(game, new Set()));
    }

    /** Sends every die to where `game` says it belongs; dice with no place leave. */
    sync(game: Game, consumed: ReadonlySet<string>, stagger = 0): Promise<void> {
        const homes = this.homes(game, consumed);
        const moves: Promise<void>[] = [];
        for (const key of this.world.keys()) {
            if (!homes.has(key)) moves.push(this.world.remove(key));
        }
        let order = 0;
        for (const [key, home] of homes) {
            if (!this.world.has(key)) continue;
            moves.push(this.world.sendHome(key, home, order * stagger));
            order += 1;
        }
        return Promise.all(moves).then(() => undefined);
    }

    specs(game: Game): DieSpec[] {
        const specs: DieSpec[] = [];
        game.players.forEach((player, index) => {
            for (const die of player.dice) {
                specs.push({
                    key: DiceDirector.playerKey(die.id),
                    value: die.face,
                    side: 'left',
                    look: { style: 'acolyte', trim: ACOLYTE_DICE_TRIM[index % ACOLYTE_DICE_TRIM.length]! },
                });
            }
        });
        game.opponentPlan?.faces.forEach((face, index) => {
            specs.push({ key: DiceDirector.wardenKey(game.round, index), value: face, side: 'right', look: { style: 'warden', trim: WARDEN_DICE_TRIM } });
        });
        return specs;
    }

    homes(game: Game, consumed: ReadonlySet<string>): Map<string, DieHome> {
        const homes = new Map<string, DieHome>();
        if (game.phase !== 'plan' && game.phase !== 'confirm' && game.phase !== 'resolve') return homes;
        const pending = game.pendingActionId != null ? actionById(game.pendingActionId) : null;
        for (const player of game.players) {
            const planning = game.phase === 'plan' && game.activePlayerId === player.id && !player.queueLocked;
            if (planning) {
                player.dice.forEach((die, index) => {
                    if (die.spent) return;
                    homes.set(DiceDirector.playerKey(die.id), { ...PlanPanel.diceSlot(index), dim: Boolean(pending && die.face < pending.tier) });
                });
                player.queue.forEach((entry, index) => homes.set(DiceDirector.playerKey(entry.dieId), PlanPanel.queueSlot(index)));
                continue;
            }
            const waiting = game.phase === 'plan' && !player.queueLocked;
            const kept = (waiting ? player.dice.map((die) => die.id) : player.queue.map((entry) => entry.dieId))
                .map((id) => DiceDirector.playerKey(id))
                .filter((key) => !consumed.has(key));
            kept.forEach((key, index) => homes.set(key, this.plateSlot(player.id, index, kept.length)));
        }
        game.opponentPlan?.faces.forEach((_, index) => {
            const key = DiceDirector.wardenKey(game.round, index);
            if (!consumed.has(key)) homes.set(key, IntentPanel.dieHome(index));
        });
        return homes;
    }

    private ownerTags(game: Game, layer: Container): Container[] {
        const groups = new Map<string, { name: string; color: number; keys: string[]; }>();
        game.players.forEach((player) => {
            if (player.dice.length === 0) return;
            groups.set(`p${player.id}`, { name: player.name, color: COLORS.goldBright, keys: player.dice.map((die) => DiceDirector.playerKey(die.id)) });
        });
        const wardenKeys = game.opponentPlan?.faces.map((_, index) => DiceDirector.wardenKey(game.round, index)) ?? [];
        if (wardenKeys.length > 0) groups.set('w', { name: 'Warden', color: 0xd4c4ff, keys: wardenKeys });
        const tags: Container[] = [];
        for (const group of groups.values()) {
            for (const key of group.keys) {
                const at = this.world.screenOf(key);
                if (!at) continue;
                const tag = label(group.name, displayStyle(18, { fill: group.color, dropShadow: { ...SHADOW, blur: 8, alpha: 1 } }), 0.5, 0);
                tag.position.set(at.x, at.y + at.size * 0.55);
                tag.alpha = 0;
                layer.addChild(tag);
                gsap.to(tag, { alpha: 1, duration: 0.25 });
                tags.push(tag);
            }
        }
        return tags;
    }
}
