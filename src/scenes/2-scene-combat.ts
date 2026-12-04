import { gsap } from "gsap";
import { Container, Graphics, Sprite } from "pixi.js";
import { Acolyte } from "../entities/2-fighter-acolyte";
import { DustMotes } from "../entities/0-container-dust-motes";
import { type Fighter } from "../entities/0-container-fighter";
import { HealthPlate, type Threat } from "../entities/0-container-health-plate";
import { NaveBackdrop } from "../entities/nave-backdrop";
import { Warden } from "../entities/2-fighter-warden";
import { flameBurst, healMotes, holyBeam, shake, slashArc, sparks, wardFlash } from "../fx/effects";
import { audio } from "../game/8-assets-audio";
import { dispose, reducedMotion, tween, wait } from "../game/motion";
import { COLORS } from "../game/theme";
import { actionById } from "../modules/8-config";
import { playerById } from "../modules/state";
import { type AppState, type Command, type Game, type Step } from "../modules/9-types";
import { floatText } from "../ui/6-floating-text";
import { vignetteTexture } from "../ui/7-soft-textures";
import { Toast } from "../ui/2-toast";
import { CombatLog } from "./combat/1-container-combat-log";
import { ConfirmPanel } from "./combat/1-container-confirm-panel";
import { DialogueOverlay, type DialogueHandlers } from "./combat/1-container-dialogue-overlay";
import { DiceDirector } from "./combat/0-dice-director";
import { Dock } from "./combat/1-container-dock";
import { IntentPanel } from "./combat/1-container-intent-panel";
import { ACOLYTE_HEIGHT, GROUND_Y, WARDEN_HEIGHT, WARDEN_X, acolytePlateWidth, acolyteX } from "./combat/layout";
import { PlanPanel } from "./combat/1-container-plan-panel";
import { ResolvePanel } from "./combat/1-container-resolve-panel";
import { ResultsOverlay } from "./combat/1-container-results-overlay";
import { RollPanel } from "./combat/1-container-roll-panel";
import { TopBar } from "./combat/1-container-top-bar";
import { type Scene, type SceneContext } from "./9-scene";

/** Distance from the target at which each side stops its run; the attack's own lunge closes the rest. */
const ACOLYTE_REACH = 250;
const WARDEN_REACH = 300;

//---------------------------------------------------------------------------

/** The encounter: the nave, the fighters, the HUD, the dice and the presentation of every blow. */
export class CombatScene implements Scene {
    readonly view = new Container();
    private readonly stage = new Container();
    private readonly backdrop = new NaveBackdrop(GROUND_Y);
    private readonly dust = new DustMotes({ x: 700, y: 120, width: 760, height: 640 }, 60);
    private readonly fighters = new Container({ sortableChildren: true });
    private readonly fx = new Container();
    private readonly acolytes = new Map<number, Acolyte>();
    private readonly warden = new Warden(WARDEN_HEIGHT);
    private readonly plates = new Map<number, HealthPlate>();
    private readonly wardenPlate: HealthPlate;
    private readonly topBar: TopBar;
    private readonly log = new CombatLog();
    private readonly intent = new IntentPanel();
    private readonly dock = new Dock();
    private readonly trayDim = new Graphics().rect(-200, -200, 2320, 1480).fill({ color: 0x020206 });
    private readonly labels = new Container();
    private readonly floats = new Container();
    private readonly dialogue: DialogueOverlay;
    private readonly results: ResultsOverlay;
    private readonly toast = new Toast();
    private readonly director: DiceDirector;
    private readonly dialogueHandlers: DialogueHandlers;
    private readonly consumed = new Set<string>();
    private game: Game;
    private playing: Promise<void> | null = null;
    private autoResolving = false;

    constructor(
        private readonly context: SceneContext,
        state: AppState,
    ) {
        if (state.screen !== 'play') throw new Error('The combat scene needs an encounter');
        this.game = state.game;
        const game = state.game;

        game.players.forEach((player, index) => {
            const acolyte = new Acolyte(player.id, index, ACOLYTE_HEIGHT);
            acolyte.position.set(acolyteX(index, game.players.length), GROUND_Y - index * 4);
            acolyte.zIndex = index;
            this.fighters.addChild(acolyte);
            this.acolytes.set(player.id, acolyte);
            const plate = new HealthPlate(player.name, false, player.isHost, acolytePlateWidth(game.players.length));
            plate.position.set(acolyte.x, acolyte.headY - 16);
            this.plates.set(player.id, plate);
        });
        this.warden.position.set(WARDEN_X, GROUND_Y);
        this.warden.zIndex = 10;
        this.fighters.addChild(this.warden);
        this.wardenPlate = new HealthPlate(game.warden.name, true, false);
        this.wardenPlate.position.set(WARDEN_X - 10, this.warden.headY - 14);

        const vignette = new Sprite(vignetteTexture());
        vignette.setSize(1920, 1080);
        this.stage.addChild(this.backdrop.back, this.dust, this.fighters, this.backdrop.front, this.fx);
        const plates = new Container();
        plates.addChild(...this.plates.values(), this.wardenPlate);

        this.topBar = new TopBar(() => this.log.toggle());
        this.log.position.set(24, 82);
        this.trayDim.alpha = 0;
        this.trayDim.eventMode = 'none';

        this.dialogueHandlers = {
            next: () => context.store.dispatch({ type: 'continue' }),
            skip: () => context.store.dispatch({ type: 'skip-dialogue' }),
        };
        this.dialogue = new DialogueOverlay(this.dialogueHandlers);
        this.results = new ResultsOverlay(() => context.store.dispatch({ type: 'new-campaign' }));

        this.director = new DiceDirector(context.dice.world, (playerId, index, count) => {
            const plate = this.plates.get(playerId)!;
            const y = plate.y - plate.plateHeight + plate.diceRowY();
            return { x: plate.x + (index - (count - 1) / 2) * 62, y, size: 54 };
        });

        this.view.addChild(
            this.stage,
            vignette,
            plates,
            this.intent,
            this.log,
            this.topBar,
            this.dock,
            this.trayDim,
            context.dice,
            this.labels,
            this.floats,
            this.dialogue,
            this.results,
            this.toast,
        );
        context.dice.world.clear();
        this.sync(game, false);
    }

    onState(next: AppState, previous: AppState, command: Command): void {
        if (next.screen !== 'play') return;
        const game = next.game;
        const before = previous.screen === 'play' ? previous.game : game;
        switch (command.type) {
            case 'roll':
                this.play(this.presentRoll(game));
                return;
            case 'resolve-next':
                this.play(this.presentStep(before, game));
                return;
            case 'spend-die':
            case 'select-action':
            case 'move-queue':
                this.reportRefusal(before, game);
                if (command.type === 'spend-die' && this.queued(game) > this.queued(before)) audio.play('whoosh', { volume: 0.45, rate: 1.2 });
                break;
            case 'lock':
                audio.play('lock', { volume: 0.8 });
                break;
            case 'confirm':
                audio.play('lock', { volume: 0.5, rate: 1.3 });
                break;
            default:
                break;
        }
        this.sync(game, true);
    }

    tick(seconds: number): void {
        this.backdrop.tick(seconds);
        this.dust.tick(seconds);
    }

    primary(): void {
        if (this.context.store.busy) return;
        if (this.dialogue.visible) {
            this.dialogue.primary(this.dialogueHandlers);
            return;
        }
        if (this.results.visible) {
            this.results.primary();
            return;
        }
        this.dock.panel?.primary();
    }

    hotkey(key: string): void {
        if (key === 'l') {
            this.log.toggle();
            return;
        }
        if (this.context.store.busy) return;
        this.dock.panel?.hotkey(key);
    }

    setPointer(value: number | null): void {
        this.backdrop.setPointer(value);
    }

    destroy(): void {
        this.context.dice.world.clear();
        this.view.removeChild(this.context.dice);
        dispose(this.view);
    }

    /** Brings every view in line with `game`. Safe to call repeatedly. */
    private sync(game: Game, animate: boolean): void {
        this.game = game;
        this.topBar.update(game);
        this.log.update(game.log);
        for (const player of game.players) {
            const acolyte = this.acolytes.get(player.id)!;
            acolyte.setFallen(player.hp <= 0, animate);
            acolyte.setActive(game.phase === 'plan' && game.activePlayerId === player.id && player.hp > 0);
            this.plates.get(player.id)!.update(
                {
                    hp: player.hp,
                    maxHp: player.maxHp,
                    block: player.block,
                    active: game.phase === 'plan' && game.activePlayerId === player.id,
                    locked: game.phase === 'plan' && player.queueLocked,
                },
                animate,
            );
            this.plates.get(player.id)!.setThreats(this.threatsOn(game, player.id));
        }
        this.warden.setFallen(game.warden.hp <= 0, animate);
        this.wardenPlate.update({ hp: game.warden.hp, maxHp: game.warden.maxHp, block: game.warden.block, active: false, locked: false }, animate);
        this.intent.update(game, this.resolvedWardenDice(game));
        this.presentDock(game);
        this.dialogue.update(game);
        this.results.update(game);
        if (!this.context.dice.world.throwing) void this.director.sync(game, this.consumed);
    }

    private presentDock(game: Game): void {
        const store = this.context.store;
        switch (game.phase) {
            case 'roll':
                this.dock.present('roll', () => new RollPanel(() => store.dispatch({ type: 'roll' })), game);
                break;
            case 'plan': {
                const planner = game.players.find((player) => player.id === game.activePlayerId);
                if (!planner) break;
                this.dock.present(
                    `plan-${game.round}-${planner.id}`,
                    () =>
                        new PlanPanel(game, planner, {
                            selectAction: (actionId) => store.dispatch({ type: 'select-action', actionId }),
                            spendDie: (dieId) => store.dispatch({ type: 'spend-die', dieId }),
                            pairDieWithAction: (dieId, actionId) => {
                                if (store.dispatch({ type: 'select-action', actionId })) store.dispatch({ type: 'spend-die', dieId });
                            },
                            moveQueue: (index, dir) => store.dispatch({ type: 'move-queue', index, dir }),
                            lock: () => store.dispatch({ type: 'lock' }),
                            hoverDie: (dieId, hovered) => this.context.dice.world.setHover(DiceDirector.playerKey(dieId), hovered),
                        }),
                    game,
                );
                break;
            }
            case 'confirm':
                this.dock.present(
                    `confirm-${game.round}`,
                    () =>
                        new ConfirmPanel(game, {
                            moveTurn: (index, dir) => store.dispatch({ type: 'move-turn', index, dir }),
                            confirm: () => store.dispatch({ type: 'confirm' }),
                        }),
                    game,
                );
                break;
            case 'resolve':
                this.dock.present(
                    `resolve-${game.round}`,
                    () =>
                        new ResolvePanel({
                            next: () => store.dispatch({ type: 'resolve-next' }),
                            round: () => void this.autoResolve(),
                        }),
                    game,
                );
                break;
            default:
                break;
        }
        const docked = game.phase === 'roll' || game.phase === 'plan' || game.phase === 'confirm' || game.phase === 'resolve';
        this.dock.setShown(docked && !this.context.dice.world.throwing);
    }

    private play(work: Promise<void>): void {
        const panel = this.dock.panel;
        if (panel instanceof ResolvePanel) panel.setBusy(true);
        this.playing = this.context.store.hold(work).finally(() => {
            const current = this.dock.panel;
            if (current instanceof ResolvePanel) current.setBusy(this.autoResolving);
        });
    }

    private async autoResolve(): Promise<void> {
        if (this.autoResolving) return;
        this.autoResolving = true;
        try {
            while (this.game.phase === 'resolve') {
                if (!this.context.store.dispatch({ type: 'resolve-next' })) break;
                await this.playing;
                if (this.game.phase === 'resolve') await wait(0.25);
            }
        } finally {
            this.autoResolving = false;
            const panel = this.dock.panel;
            if (panel instanceof ResolvePanel) panel.setBusy(false);
        }
    }

    private async presentRoll(game: Game): Promise<void> {
        this.consumed.clear();
        this.game = game;
        this.dock.setShown(false);
        if (reducedMotion()) {
            this.director.place(game);
            this.sync(game, true);
            return;
        }
        audio.play('diceShake', { volume: 0.8 });
        gsap.to(this.trayDim, { alpha: 0.55, duration: 0.35 });
        await wait(0.3);
        const thrown = this.director.throwRound(game, this.labels);
        await thrown;
        gsap.to(this.trayDim, { alpha: 0, duration: 0.4 });
        this.sync(game, true);
    }

    private async presentStep(before: Game, after: Game): Promise<void> {
        const step = before.steps[before.stepIndex];
        if (!step) {
            this.sync(after, true);
            return;
        }
        if (step.kind === 'end-round') {
            this.toast.show('Guard fades. The round ends.', 960, 760, 'info');
            this.sync(after, true);
            await wait(0.5);
            return;
        }
        if (step.kind === 'player') await this.presentAcolyteStep(step, before, after);
        else await this.presentWardenStep(step, before, after);
        if (after.phase === 'dialogue' && after.result) await this.presentOutcome(after);
        this.sync(after, true);
    }

    private async presentAcolyteStep(step: Extract<Step, { kind: 'player'; }>, before: Game, after: Game): Promise<void> {
        const acolyte = this.acolytes.get(step.playerId)!;
        const action = actionById(step.actionId);
        const key = DiceDirector.playerKey(step.dieId);
        const was = playerById(before, step.playerId);
        const now = playerById(after, step.playerId);
        const written = after.log.slice(before.log.length);
        this.consumed.add(key);
        audio.play('whoosh', { volume: 0.4 });
        await this.context.dice.world.consume(key, acolyte.x, acolyte.chestY);
        if (was.hp <= 0) {
            this.toast.show(`${was.name} has fallen. ${action.name} is skipped.`, 960, 760, 'info');
            await wait(0.4);
            return;
        }
        const plate = this.plates.get(step.playerId)!;
        const updatePlate = (): void => plate.update({ hp: now.hp, maxHp: now.maxHp, block: now.block, active: false, locked: false }, true);

        if (written.some((line) => line.includes('Fallback: Brace'))) {
            this.toast.show('Nothing left to strike. Fallback: Brace.', 960, 760, 'info');
            await this.guardUp(acolyte, now.block - was.block);
            updatePlate();
            return;
        }

        const dealt = before.warden.hp - after.warden.hp;
        const absorbed = before.warden.block - after.warden.block;
        const heavy = dealt >= 12;
        const hitWarden = (sound: 'hitSword' | 'fireSlash' | 'holyBeam'): void => {
            this.warden.recoil(heavy);
            sparks(this.fx, this.warden.x - 30, this.warden.chestY, sound === 'fireSlash' ? COLORS.ember : COLORS.goldBright, 24, heavy ? 1.3 : 1);
            if (sound !== 'holyBeam') slashArc(this.fx, this.warden.x - 60, this.warden.chestY, 1, sound === 'fireSlash' ? 0xffa070 : 0xe8eeff, heavy ? 1.3 : 1);
            if (sound !== 'holyBeam') audio.play(sound, { volume: 0.9, rate: 0.95 + Math.random() * 0.1 });
            if (absorbed > 0) audio.play('block', { volume: 0.6, rate: 0.9 });
            if (dealt > 0) floatText(this.floats, this.warden.x - 20, this.warden.headY + 40, `−${dealt}`, COLORS.blood, { size: heavy ? 70 : 56 });
            if (absorbed > 0) floatText(this.floats, this.warden.x + 70, this.warden.headY + 90, `${absorbed} blocked`, COLORS.guard, { size: 30, delay: 0.1 });
            this.wardenPlate.update({ hp: after.warden.hp, maxHp: after.warden.maxHp, block: after.warden.block, active: false, locked: false }, true);
            shake(this.stage, heavy ? 16 : 8);
        };

        switch (action.kind) {
            case 'strike':
                await this.charge(acolyte, this.warden.x - ACOLYTE_REACH, () => acolyte.strike(() => hitWarden('hitSword')));
                break;
            case 'reckless':
                flameBurst(this.fx, acolyte.x + 40, acolyte.chestY);
                audio.play('fireSlash', { volume: 0.5, rate: 0.8 });
                await this.charge(acolyte, this.warden.x - ACOLYTE_REACH, () =>
                    acolyte.strike(() => {
                        hitWarden('fireSlash');
                        const self = was.hp - now.hp;
                        acolyte.recoil(false);
                        if (self > 0) floatText(this.floats, acolyte.x, acolyte.headY + 30, `−${self}`, COLORS.ember, { size: 44, delay: 0.25 });
                        updatePlate();
                    }),
                );
                break;
            case 'judgment': {
                await acolyte.invoke();
                audio.play('holyBeam', { volume: 0.9 });
                const beam = holyBeam(this.fx, this.warden.x, GROUND_Y);
                await wait(0.3);
                hitWarden('holyBeam');
                await beam;
                break;
            }
            case 'guard':
                await this.guardUp(acolyte, now.block - was.block);
                updatePlate();
                break;
            case 'hymn': {
                const healed = now.hp - was.hp;
                void acolyte.invoke();
                healMotes(this.fx, acolyte.x, acolyte.y, acolyte.figureHeight);
                audio.play('heal', { volume: 0.8 });
                await wait(0.35);
                floatText(this.floats, acolyte.x, acolyte.headY + 30, healed > 0 ? `+${healed}` : 'unwounded', COLORS.heal, { size: healed > 0 ? 54 : 30 });
                updatePlate();
                await wait(0.5);
                break;
            }
        }
    }

    private async presentWardenStep(step: Extract<Step, { kind: 'opponent'; }>, before: Game, after: Game): Promise<void> {
        const key = DiceDirector.wardenKey(before.round, step.dieIndex);
        this.intent.setCurrent(step.dieIndex);
        this.consumed.add(key);
        audio.play('whoosh', { volume: 0.4, rate: 0.8 });
        await this.context.dice.world.consume(key, this.warden.x, this.warden.chestY);
        const target =
            after.players.find((player) => {
                const was = playerById(before, player.id);
                return was.hp !== player.hp || was.block !== player.block;
            }) ?? null;
        if (!target) {
            this.toast.show(`${step.cardName} finds nobody left to strike.`, 960, 760, 'info');
            this.intent.setCurrent(null);
            return;
        }
        const aimed = playerById(before, step.targetId);
        if (target.id !== aimed.id) this.toast.show(`${aimed.name} has fallen. Fallback: ${step.cardName} turns on ${target.name}.`, 960, 760, 'info');
        const was = playerById(before, target.id);
        const acolyte = this.acolytes.get(target.id)!;
        const plate = this.plates.get(target.id)!;
        const dealt = was.hp - target.hp;
        const absorbed = was.block - target.block;
        await this.charge(this.warden, acolyte.x + WARDEN_REACH, () =>
            this.warden.strike(() => {
                acolyte.recoil(step.primary);
                sparks(this.fx, acolyte.x + 30, acolyte.chestY, 0xffd8b0, 22, step.primary ? 1.3 : 1);
                slashArc(this.fx, acolyte.x + 70, acolyte.chestY, -1, 0xffe4d8, step.primary ? 1.4 : 1.1);
                audio.play('hitHalberd', { volume: 0.9, rate: 0.95 + Math.random() * 0.1 });
                if (absorbed > 0) {
                    audio.play('block', { volume: 0.75 });
                    wardFlash(this.fx, acolyte.x, acolyte.chestY, acolyte.figureHeight * 0.32);
                    floatText(this.floats, acolyte.x - 70, acolyte.headY + 90, `${absorbed} blocked`, COLORS.guard, { size: 30, delay: 0.1 });
                }
                if (dealt > 0) floatText(this.floats, acolyte.x, acolyte.headY + 40, `−${dealt}`, COLORS.blood, { size: step.primary ? 66 : 54 });
                plate.update({ hp: target.hp, maxHp: target.maxHp, block: target.block, active: false, locked: false }, true);
                shake(this.stage, step.primary ? 18 : 9);
            }),
        );
        this.intent.setCurrent(null);
    }

    private async presentOutcome(after: Game): Promise<void> {
        this.dock.setShown(false);
        for (const player of after.players) this.acolytes.get(player.id)!.setFallen(player.hp <= 0, true);
        this.warden.setFallen(after.warden.hp <= 0, true);
        if (after.result?.kind === 'victory') {
            shake(this.stage, 22);
            sparks(this.fx, this.warden.x, this.warden.chestY, COLORS.holy, 40, 1.6);
            audio.play('stingVictory', { volume: 0.85, delay: 0.3 });
        } else {
            audio.play('stingDefeat', { volume: 0.85, delay: 0.3 });
        }
        audio.duckMusic(6);
        await wait(1.4);
    }

    /** Runs up to striking range, acts, and walks back. */
    private async charge(fighter: Fighter, x: number, act: () => Promise<void>): Promise<void> {
        if (reducedMotion()) {
            await act();
            return;
        }
        const home = fighter.x;
        const z = fighter.zIndex;
        fighter.zIndex = 50;
        this.backdrop.setThinned(true);
        await tween(fighter, { x, duration: 0.38, ease: 'power2.in' });
        await act();
        await tween(fighter, { x: home, duration: 0.5, ease: 'power2.inOut' });
        this.backdrop.setThinned(false);
        fighter.zIndex = z;
    }

    private async guardUp(acolyte: Acolyte, gained: number): Promise<void> {
        void acolyte.invoke();
        wardFlash(this.fx, acolyte.x, acolyte.chestY, acolyte.figureHeight * 0.34);
        audio.play('block', { volume: 0.55, rate: 1.25 });
        floatText(this.floats, acolyte.x, acolyte.headY + 30, `+${gained} guard`, COLORS.guard, { size: 38 });
        await wait(0.6);
    }

    private threatsOn(game: Game, playerId: number): Threat[] {
        const plan = game.opponentPlan;
        if (!plan || (game.phase !== 'plan' && game.phase !== 'confirm' && game.phase !== 'resolve')) return [];
        const done = this.resolvedWardenDice(game);
        return plan.cards.filter((card, index) => card.targetId === playerId && !done.has(index)).map((card) => ({ damage: card.damage, primary: card.primary }));
    }

    private resolvedWardenDice(game: Game): Set<number> {
        const done = new Set<number>();
        if (game.phase !== 'resolve') return done;
        game.steps.slice(0, game.stepIndex).forEach((step) => {
            if (step.kind === 'opponent') done.add(step.dieIndex);
        });
        return done;
    }

    private queued(game: Game): number {
        return game.players.reduce((sum, player) => sum + player.queue.length, 0);
    }

    /** The rules answer an invalid move with a log line; show it where the player is looking. */
    private reportRefusal(before: Game, after: Game): void {
        if (after.log.length <= before.log.length) return;
        if (this.queued(after) !== this.queued(before)) return;
        const line = after.log.at(-1);
        if (line) {
            this.toast.show(line, 960, 790, 'warn');
            audio.play('uiClick', { volume: 0.6, rate: 0.6 });
        }
    }
}
