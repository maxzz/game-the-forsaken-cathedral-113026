import { gsap } from "gsap";
import { Application, Container, Graphics, Text } from "pixi.js";
import { TextureLoader } from "three";
import { DiceLayer } from "../dice/1-container-dice-layer";
import { DiceWorld } from "../dice/0-world-dice-world";
import { type AppState, type Command } from "../modules/9-types";
import { CombatScene } from "../scenes/2-scene-combat";
import { EndingScene } from "../scenes/3-scene-ending";
import { RosterScene } from "../scenes/1-scene-roster";
import { sceneKeyOf, type Scene, type SceneContext, type SceneKey } from "../scenes/9-scene";
import { TRAY_URL, imageOf, loadArt } from "./8-assets-images";
import { audio } from "./8-assets-audio";
import { Store } from "./store";
import { COLORS, FONTS, displayStyle, label, setTextResolution, uiStyle } from "./theme";
import { DESIGN_HEIGHT, DESIGN_WIDTH, Viewport } from "./viewport";

const FONT_FACES = ['500 32px Cinzel', '700 32px Cinzel', '400 20px Outfit', '500 20px Outfit', '600 20px Outfit'];

/** Owns the Pixi application, the stage scaling, scene changes and input. */
export class GameApp {
    private readonly stage = new Container();
    private readonly sceneLayer = new Container();
    private readonly curtain = new Graphics();
    private readonly context: SceneContext;
    private scene: Scene;
    private sceneKey: SceneKey;
    private changing: Promise<void> = Promise.resolve();

    static async boot(host: HTMLElement): Promise<GameApp> {
        await Promise.all(FONT_FACES.map((face) => document.fonts.load(face)));
        const app = new Application();
        await app.init({
            resizeTo: host,
            background: COLORS.night,
            antialias: true,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2),
            preference: 'webgl',
        });
        app.canvas.className = 'stage';
        host.appendChild(app.canvas);
        const overlay = document.createElement('div');
        overlay.className = 'dom-overlay';
        host.appendChild(overlay);

        const viewport = new Viewport();
        const loader = new LoadingScreen();
        app.stage.addChild(loader);
        const fit = (): void => {
            viewport.update(app.screen.width, app.screen.height, app.renderer.resolution);
            loader.fit(viewport);
        };
        fit();
        app.renderer.on('resize', fit);

        let artDone = 0;
        let soundDone = 0;
        const report = (): void => loader.setProgress(artDone * 0.8 + soundDone * 0.2);
        const [tray] = await Promise.all([
            new TextureLoader().loadAsync(TRAY_URL),
            loadArt((done) => {
                artDone = done;
                report();
            }),
            audio.load((done) => {
                soundDone = done;
                report();
            }),
        ]);
        const world = new DiceWorld({ limestone: imageOf('limestone'), obsidian: imageOf('obsidian'), tray });
        const dice = new DiceLayer(world);
        app.renderer.off('resize', fit);
        await loader.finish();
        loader.destroy({ children: true });
        return new GameApp(app, host, overlay, viewport, dice);
    }

    private constructor(
        private readonly app: Application,
        private readonly host: HTMLElement,
        overlay: HTMLElement,
        private readonly viewport: Viewport,
        private readonly dice: DiceLayer,
    ) {
        const store = new Store();
        const context: SceneContext = { store, viewport, overlay, dice };
        this.context = context;
        if (import.meta.env.DEV) Object.assign(window, { __game: { store, app, stage: this.stage } });
        this.curtain.rect(-2000, -2000, DESIGN_WIDTH + 4000, DESIGN_HEIGHT + 4000).fill({ color: 0x000000 });
        this.curtain.alpha = 1;
        this.curtain.eventMode = 'none';
        const frame = new Graphics().rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill(0xffffff);
        this.sceneLayer.mask = frame;
        this.stage.addChild(this.sceneLayer, frame, this.curtain);
        app.stage.addChild(this.stage);
        app.stage.eventMode = 'static';

        this.sceneKey = sceneKeyOf(store.current);
        this.scene = this.createScene(this.sceneKey, store.current);
        this.sceneLayer.addChild(this.scene.view);
        gsap.to(this.curtain, { alpha: 0, duration: 0.8 });

        store.subscribe((next, previous, command) => this.onState(next, previous, command));
        app.renderer.on('resize', () => this.layout());
        this.layout();
        app.ticker.add((ticker) => {
            const seconds = ticker.deltaMS / 1000;
            this.scene.tick(seconds);
            this.dice.tick(seconds);
        });
        this.bindInput();
    }

    private onState(next: AppState, previous: AppState, command: Command): void {
        const key = sceneKeyOf(next);
        if (key === this.sceneKey) {
            this.scene.onState(next, previous, command);
            return;
        }
        this.sceneKey = key;
        this.changing = this.changing.then(() => this.changeScene(key));
    }

    private async changeScene(key: SceneKey): Promise<void> {
        await this.context.store.hold(
            (async () => {
                await new Promise<void>((resolve) => gsap.to(this.curtain, { alpha: 1, duration: 0.45, onComplete: resolve }));
                this.scene.destroy();
                this.scene = this.createScene(key, this.context.store.current);
                this.sceneLayer.addChild(this.scene.view);
                this.refreshText();
                await new Promise<void>((resolve) => gsap.to(this.curtain, { alpha: 0, duration: 0.6, onComplete: resolve }));
            })(),
        );
    }

    private createScene(key: SceneKey, state: AppState): Scene {
        if (key === 'roster') return new RosterScene(this.context, state);
        if (key === 'ending') return new EndingScene(this.context, state);
        return new CombatScene(this.context, state);
    }

    private layout(): void {
        const { width, height } = this.app.screen;
        this.viewport.update(width, height, this.app.renderer.resolution);
        this.stage.scale.set(this.viewport.scale);
        this.stage.position.set(this.viewport.offsetX, this.viewport.offsetY);
        this.dice.resize(this.viewport.density);
        this.refreshText();
    }

    /** Re-renders text at the stage's current pixel density so it stays sharp at any window size. */
    private refreshText(): void {
        const resolution = Math.max(1, Math.min(3, this.viewport.density * 1.15));
        setTextResolution(resolution);
        const visit = (node: Container): void => {
            if (node instanceof Text && Math.abs(node.resolution - resolution) > 0.05) node.resolution = resolution;
            for (const child of node.children) visit(child as Container);
        };
        visit(this.stage);
    }

    private bindInput(): void {
        const unlock = (): void => {
            audio.unlock();
            audio.startMusic();
        };
        this.host.addEventListener('pointerdown', unlock);
        window.addEventListener('keydown', (event) => {
            unlock();
            const target = event.target;
            if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
            if (event.repeat) return;
            const key = event.key.toLowerCase();
            if (key === 'enter' || key === ' ') {
                event.preventDefault();
                this.scene.primary();
            } else if (key === 'm') {
                audio.setMuted(!audio.muted);
            } else if (/^[1-9]$/.test(key) || key === 'l') {
                this.scene.hotkey(key);
            }
        });
        this.app.stage.on('pointermove', (event) => {
            const x = (event.global.x - this.viewport.offsetX) / this.viewport.scale;
            this.scene.setPointer(Math.max(-1, Math.min(1, (x / DESIGN_WIDTH - 0.5) * 2)));
        });
        this.app.stage.on('pointerleave', () => this.scene.setPointer(null));
        this.app.stage.hitArea = { contains: () => true };
    }
}

/** Shown while art and sound load: the title and a gold thread filling up. */
class LoadingScreen extends Container {
    private readonly bar = new Graphics();
    private readonly inner = new Container();
    private progress = 0;

    constructor() {
        super();
        const title = label('THE FORSAKEN CATHEDRAL', displayStyle(46, { fill: COLORS.gold, letterSpacing: 10, fontFamily: FONTS.display }), 0.5, 0.5);
        title.position.set(960, 500);
        const hint = label('Lighting the candles…', uiStyle(18, { fill: COLORS.faint }), 0.5, 0.5);
        hint.position.set(960, 610);
        this.inner.addChild(title, hint, this.bar);
        this.addChild(this.inner);
        this.draw();
    }

    fit(viewport: Viewport): void {
        this.inner.scale.set(viewport.scale);
        this.inner.position.set(viewport.offsetX, viewport.offsetY);
    }

    setProgress(progress: number): void {
        this.progress = Math.max(this.progress, Math.min(1, progress));
        this.draw();
    }

    finish(): Promise<void> {
        this.setProgress(1);
        return new Promise((resolve) => gsap.to(this.inner, { alpha: 0, duration: 0.35, delay: 0.15, onComplete: resolve }));
    }

    private draw(): void {
        this.bar
            .clear()
            .rect(660, 556, 600, 2)
            .fill({ color: COLORS.goldDeep, alpha: 0.6 })
            .rect(660, 555, 600 * this.progress, 4)
            .fill({ color: COLORS.goldBright });
    }
}
