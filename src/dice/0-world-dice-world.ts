import {
    ACESFilmicToneMapping,
    AmbientLight,
    DirectionalLight,
    Euler,
    HemisphereLight,
    Mesh,
    MeshStandardMaterial,
    OrthographicCamera,
    PCFSoftShadowMap,
    PerspectiveCamera,
    PlaneGeometry,
    PMREMGenerator,
    PointLight,
    Quaternion,
    Scene,
    SRGBColorSpace,
    Vector3,
    WebGLRenderer,
    type BufferGeometry,
    type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { D12Die, buildDieGeometry, type DieLook } from "./d12-die";
import { buildD12, faceByValue, presentFace, type D12Face, type D12Geometry } from "./d12-geometry";
import { paintFaceAtlas, type DieStyle, type FaceAtlas } from "./face-atlas";
import { mulberry32, simulateThrow, type ThrowPlan, type ThrowSide } from "./throw-simulation";

export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

/** World size of the tray picture; the inner velvet is where the physics walls stand. */
const TRAY_WIDTH = 19.2;
const TRAY_DEPTH = TRAY_WIDTH * (1105 / 2048);
const TRAY_INNER = { halfWidth: 7.55, halfDepth: 3.25 };
/** Apparent diameter of a die in world units, used to turn pixel sizes into scale. */
const DIE_SPAN = 1.85;
const PLAYBACK_RATE = 1.3;

export interface DieSpec {
    readonly key: string;
    readonly value: number;
    readonly look: DieLook;
    readonly side: ThrowSide;
}

/** Where a die rests in the interface, in 1920×1080 design pixels. */
export interface DieHome {
    readonly x: number;
    readonly y: number;
    readonly size: number;
    readonly dim?: boolean;
}

interface Pose {
    position: Vector3;
    quaternion: Quaternion;
    scale: number;
}

interface Motion {
    readonly from: Pose;
    readonly to: Pose;
    readonly lift: number;
    readonly duration: number;
    readonly ease: (t: number) => number;
    elapsed: number;
    readonly done: () => void;
}

class DieActor {
    space: 'tray' | 'ui' = 'tray';
    pose: Pose = { position: new Vector3(), quaternion: new Quaternion(), scale: 1 };
    motion: Motion | null = null;
    home: DieHome | null = null;
    hover = 0;
    hoverTarget = 0;
    pulse = false;
    pulseTime = 0;
    leaving = false;

    constructor(
        readonly key: string,
        readonly value: number,
        readonly face: D12Face,
        readonly die: D12Die,
        /** Small per-die yaw so a row of dice does not look stamped. */
        readonly yaw: number,
    ) { }
}

export interface DiceWorldAssets {
    readonly limestone: CanvasImageSource & { width: number; height: number; };
    readonly obsidian: CanvasImageSource & { width: number; height: number; };
    readonly tray: Texture;
}

//---------------------------------------------------------------------------

export class DiceWorld {
    readonly canvas = document.createElement('canvas');
    /** Called for each audible collision while a throw plays, 0..1. */
    onImpact: ((strength: number) => void) | null = null;

    private readonly renderer: WebGLRenderer;
    private readonly trayScene = new Scene();
    private readonly uiScene = new Scene();
    private readonly trayCamera = new PerspectiveCamera(30, DESIGN_WIDTH / DESIGN_HEIGHT, 1, 120);
    private readonly uiCamera = new OrthographicCamera(0, DESIGN_WIDTH, 0, -DESIGN_HEIGHT, 0.1, 4000);
    private readonly tray: Mesh<PlaneGeometry, MeshStandardMaterial>;
    private readonly geometry: D12Geometry = buildD12(1);
    private readonly shape: BufferGeometry;
    private readonly atlases: Record<DieStyle, FaceAtlas>;
    private readonly actors = new Map<string, DieActor>();
    private trayOpacity = 0;
    private trayTarget = 0;
    private playback: { plan: ThrowPlan; time: number; impact: number; resolve: () => void; } | null = null;
    private dirty = true;

    constructor(assets: DiceWorldAssets) {
        this.renderer = new WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true,
            premultipliedAlpha: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
        });
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.autoClear = false;
        this.renderer.outputColorSpace = SRGBColorSpace;
        this.renderer.toneMapping = ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFSoftShadowMap;
        this.setPixelSize(DESIGN_WIDTH, DESIGN_HEIGHT);

        const pmrem = new PMREMGenerator(this.renderer);
        const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        this.trayCamera.position.set(0, 24.5, 14.2);
        this.trayCamera.lookAt(0, 0, 1.15);
        this.trayCamera.updateMatrixWorld();
        this.uiCamera.position.set(0, 0, 1000);
        this.uiCamera.updateMatrixWorld();

        this.trayScene.environment = environment;
        this.trayScene.environmentIntensity = 0.55;
        this.uiScene.environment = environment;
        this.uiScene.environmentIntensity = 0.55;
        this.uiScene.environmentRotation = new Euler().setFromQuaternion(this.trayCamera.quaternion.clone().invert());

        const key = new DirectionalLight(0xe6ebff, 2.2);
        key.position.set(-7, 18, 9);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.camera.left = -13;
        key.shadow.camera.right = 13;
        key.shadow.camera.top = 9;
        key.shadow.camera.bottom = -9;
        key.shadow.camera.near = 1;
        key.shadow.camera.far = 60;
        key.shadow.bias = -0.0004;
        key.shadow.normalBias = 0.02;
        key.shadow.radius = 5;
        this.trayScene.add(key, new HemisphereLight(0xb4c0ff, 0x24161e, 0.75));
        const candle = new PointLight(0xffb36b, 90, 45, 2);
        candle.position.set(13, 7, -3);
        this.trayScene.add(candle);

        const toCamera = this.trayCamera.quaternion.clone().invert();
        const uiKey = new DirectionalLight(0xe6ebff, 2.1);
        uiKey.position.copy(key.position.clone().normalize().applyQuaternion(toCamera).multiplyScalar(1000));
        const uiCandle = new DirectionalLight(0xffb36b, 0.9);
        uiCandle.position.copy(candle.position.clone().normalize().applyQuaternion(toCamera).multiplyScalar(1000));
        const uiSky = new HemisphereLight(0xb4c0ff, 0x24161e, 0.75);
        uiSky.position.copy(new Vector3(0, 1, 0).applyQuaternion(toCamera));
        this.uiScene.add(uiKey, uiCandle, uiSky, new AmbientLight(0x6a6080, 0.25));

        assets.tray.colorSpace = SRGBColorSpace;
        assets.tray.anisotropy = 8;
        this.tray = new Mesh(
            new PlaneGeometry(TRAY_WIDTH, TRAY_DEPTH),
            new MeshStandardMaterial({ map: assets.tray, transparent: true, opacity: 0, roughness: 0.92, metalness: 0, depthWrite: false }),
        );
        this.tray.rotation.x = -Math.PI / 2;
        this.tray.receiveShadow = true;
        this.tray.renderOrder = -1;
        this.tray.visible = false;
        this.trayScene.add(this.tray);

        this.shape = buildDieGeometry(this.geometry);
        this.atlases = {
            acolyte: paintFaceAtlas('acolyte', assets.limestone, this.geometry),
            warden: paintFaceAtlas('warden', assets.obsidian, this.geometry),
        };
    }

    get throwing(): boolean {
        return this.playback !== null;
    }

    setPixelSize(width: number, height: number): void {
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(width, height, false);
        this.dirty = true;
    }

    showTray(visible: boolean): void {
        this.trayTarget = visible ? 1 : 0;
        this.dirty = true;
    }

    /** Throws the dice into the tray. Resolves once every die is at rest showing its value. */
    throwDice(specs: readonly DieSpec[]): Promise<void> {
        for (const spec of specs) this.removeNow(spec.key);
        const plan = simulateThrow(
            specs.map((spec) => ({ key: spec.key, value: spec.value, side: spec.side })),
            this.geometry,
            TRAY_INNER,
            mulberry32((Math.random() * 2 ** 32) >>> 0),
        );
        for (const spec of specs) {
            const actor = this.createActor(spec);
            actor.space = 'tray';
            this.trayScene.add(actor.die.root);
        }
        this.showTray(true);
        return new Promise((resolve) => {
            this.playback = { plan, time: 0, impact: 0, resolve };
            this.applyFrame(plan, 0);
        });
    }

    /** Shows dice at their homes without a throw, for reduced motion. */
    place(specs: readonly DieSpec[], homes: ReadonlyMap<string, DieHome>): void {
        for (const spec of specs) {
            const home = homes.get(spec.key);
            if (!home) continue;
            this.removeNow(spec.key);
            const actor = this.createActor(spec);
            actor.space = 'ui';
            this.uiScene.add(actor.die.root);
            actor.home = home;
            actor.pose = this.homePose(actor, home);
            actor.die.setDim(Boolean(home.dim));
            this.applyPose(actor);
        }
        this.dirty = true;
    }

    has(key: string): boolean {
        return this.actors.has(key) && !this.actors.get(key)!.leaving;
    }

    keys(): string[] {
        return [...this.actors.values()].filter((actor) => !actor.leaving).map((actor) => actor.key);
    }

    /** Screen position of a die, in design pixels. */
    screenOf(key: string): { x: number; y: number; size: number; } | null {
        const actor = this.actors.get(key);
        if (!actor) return null;
        if (actor.space === 'ui') return { x: actor.pose.position.x, y: -actor.pose.position.y, size: actor.pose.scale * DIE_SPAN };
        return this.projectTray(actor.die.root.position);
    }

    /** Moves a die to its resting place in the interface, or removes it when `home` is null. */
    sendHome(key: string, home: DieHome | null, delay = 0, duration = 0.55): Promise<void> {
        const actor = this.actors.get(key);
        if (!actor || actor.leaving) return Promise.resolve();
        if (!home) return this.remove(key);
        const same =
            actor.home && actor.space === 'ui' && !actor.motion && actor.home.x === home.x && actor.home.y === home.y && actor.home.size === home.size;
        actor.die.setDim(Boolean(home.dim));
        if (same) {
            actor.home = home;
            this.dirty = true;
            return Promise.resolve();
        }
        if (actor.space === 'tray') this.moveToInterface(actor);
        actor.home = home;
        const to = this.homePose(actor, home);
        const travel = actor.pose.position.distanceTo(to.position);
        return this.animate(actor, to, {
            duration: travel < 1 ? 0.01 : duration,
            lift: Math.min(260, travel * 0.35),
            delay,
            ease: easeInOutCubic,
        });
    }

    /** The die is spent: it flies into whoever acts and is gone. */
    consume(key: string, x: number, y: number): Promise<void> {
        const actor = this.actors.get(key);
        if (!actor || actor.leaving) return Promise.resolve();
        if (actor.space === 'tray') this.moveToInterface(actor);
        actor.leaving = true;
        actor.pulse = false;
        const spin = new Quaternion().setFromEuler(new Euler(Math.PI * 1.2, Math.PI * 0.6, 0));
        const to: Pose = {
            position: new Vector3(x, -y, 0),
            quaternion: spin.multiply(actor.pose.quaternion.clone()),
            scale: actor.pose.scale * 0.25,
        };
        return this.animate(actor, to, { duration: 0.42, lift: 120, delay: 0, ease: easeInCubic }).then(() => this.removeNow(key));
    }

    remove(key: string): Promise<void> {
        const actor = this.actors.get(key);
        if (!actor || actor.leaving) return Promise.resolve();
        if (actor.space === 'tray') this.moveToInterface(actor);
        actor.leaving = true;
        actor.pulse = false;
        const spin = new Quaternion().setFromEuler(new Euler(0, Math.PI, Math.PI * 0.5));
        const to: Pose = {
            position: actor.pose.position.clone().add(new Vector3(0, 30, 0)),
            quaternion: spin.multiply(actor.pose.quaternion.clone()),
            scale: 0.001,
        };
        return this.animate(actor, to, { duration: 0.32, lift: 0, delay: 0, ease: easeInCubic }).then(() => this.removeNow(key));
    }

    clear(): void {
        for (const key of [...this.actors.keys()]) this.removeNow(key);
        this.playback?.resolve();
        this.playback = null;
        this.trayOpacity = 0;
        this.trayTarget = 0;
        this.tray.visible = false;
        this.dirty = true;
    }

    setHover(key: string, hovered: boolean): void {
        const actor = this.actors.get(key);
        if (!actor) return;
        actor.hoverTarget = hovered ? 1 : 0;
        this.dirty = true;
    }

    setPulse(key: string, pulse: boolean): void {
        const actor = this.actors.get(key);
        if (!actor || actor.pulse === pulse) return;
        actor.pulse = pulse;
        actor.pulseTime = 0;
        actor.die.setGlow(0);
        this.dirty = true;
    }

    update(seconds: number): void {
        const dt = Math.min(seconds, 0.05);
        if (this.playback) this.advancePlayback(dt);
        if (this.trayOpacity !== this.trayTarget) {
            const step = dt / 0.3;
            this.trayOpacity = this.trayTarget > this.trayOpacity ? Math.min(this.trayTarget, this.trayOpacity + step) : Math.max(this.trayTarget, this.trayOpacity - step);
            this.tray.material.opacity = this.trayOpacity;
            this.tray.visible = this.trayOpacity > 0.001;
            this.dirty = true;
        }
        for (const actor of this.actors.values()) {
            let changed = false;
            if (actor.motion) {
                this.advanceMotion(actor, dt);
                changed = true;
            }
            if (actor.hover !== actor.hoverTarget) {
                const step = dt / 0.14;
                actor.hover = actor.hoverTarget > actor.hover ? Math.min(1, actor.hover + step) : Math.max(0, actor.hover - step);
                changed = true;
            }
            if (actor.pulse) {
                actor.pulseTime += dt;
                actor.die.setGlow(0.55 + 0.45 * Math.sin(actor.pulseTime * 6));
                changed = true;
            }
            if (changed && actor.space === 'ui') this.applyPose(actor);
            if (changed) this.dirty = true;
        }
    }

    /** Renders when something changed. Returns whether the canvas holds a new frame. */
    render(): boolean {
        if (!this.dirty) return false;
        this.dirty = false;
        this.renderer.clear(true, true, true);
        const trayInUse = this.tray.visible || [...this.actors.values()].some((actor) => actor.space === 'tray');
        if (trayInUse) this.renderer.render(this.trayScene, this.trayCamera);
        this.renderer.clearDepth();
        this.renderer.render(this.uiScene, this.uiCamera);
        return true;
    }

    dispose(): void {
        this.clear();
        this.renderer.dispose();
    }

    private createActor(spec: DieSpec): DieActor {
        const die = new D12Die(this.shape, this.atlases[spec.look.style], spec.look);
        const yaw = ((hash(spec.key) % 1000) / 1000 - 0.5) * 0.5;
        const actor = new DieActor(spec.key, spec.value, faceByValue(this.geometry, spec.value), die, yaw);
        this.actors.set(spec.key, actor);
        return actor;
    }

    private removeNow(key: string): void {
        const actor = this.actors.get(key);
        if (!actor) return;
        actor.motion?.done();
        actor.die.dispose();
        this.actors.delete(key);
        this.dirty = true;
    }

    private advancePlayback(dt: number): void {
        const playback = this.playback!;
        playback.time += dt * PLAYBACK_RATE;
        const { plan } = playback;
        while (playback.impact < plan.impacts.length && plan.impacts[playback.impact]!.time <= playback.time) {
            this.onImpact?.(plan.impacts[playback.impact]!.strength);
            playback.impact += 1;
        }
        const frame = Math.min(plan.frameCount - 1, playback.time * plan.fps);
        this.applyFrame(plan, frame);
        this.dirty = true;
        if (playback.time >= plan.duration) {
            this.playback = null;
            playback.resolve();
        }
    }

    private applyFrame(plan: ThrowPlan, frame: number): void {
        const low = Math.floor(frame);
        const high = Math.min(plan.frameCount - 1, low + 1);
        const t = frame - low;
        const a = new Quaternion();
        const b = new Quaternion();
        for (const track of plan.tracks) {
            const actor = this.actors.get(track.key);
            if (!actor || actor.space !== 'tray') continue;
            const root = actor.die.root;
            const p = track.positions;
            root.position.set(
                lerp(p[low * 3]!, p[high * 3]!, t),
                lerp(p[low * 3 + 1]!, p[high * 3 + 1]!, t),
                lerp(p[low * 3 + 2]!, p[high * 3 + 2]!, t),
            );
            const r = track.rotations;
            a.set(r[low * 4]!, r[low * 4 + 1]!, r[low * 4 + 2]!, r[low * 4 + 3]!);
            b.set(r[high * 4]!, r[high * 4 + 1]!, r[high * 4 + 2]!, r[high * 4 + 3]!);
            root.quaternion.copy(a).slerp(b, t);
            root.scale.setScalar(1);
        }
    }

    private projectTray(position: Vector3): { x: number; y: number; size: number; } {
        const ndc = position.clone().project(this.trayCamera);
        const distance = position.distanceTo(this.trayCamera.position);
        const pixelsPerUnit = DESIGN_HEIGHT / (2 * distance * Math.tan((this.trayCamera.fov * Math.PI) / 360));
        return { x: ((ndc.x + 1) / 2) * DESIGN_WIDTH, y: ((1 - ndc.y) / 2) * DESIGN_HEIGHT, size: DIE_SPAN * pixelsPerUnit };
    }

    /** Re-seats a die from the perspective tray into the flat interface scene without a visible jump. */
    private moveToInterface(actor: DieActor): void {
        const root = actor.die.root;
        const screen = this.projectTray(root.position);
        const view = this.trayCamera.quaternion.clone().invert().multiply(root.quaternion);
        actor.space = 'ui';
        actor.pose = { position: new Vector3(screen.x, -screen.y, 0), quaternion: view, scale: screen.size / DIE_SPAN };
        this.uiScene.add(root);
        this.applyPose(actor);
    }

    private homePose(actor: DieActor, home: DieHome): Pose {
        return {
            position: new Vector3(home.x, -home.y, 0),
            quaternion: presentFace(actor.face, 0.36, actor.yaw),
            scale: home.size / DIE_SPAN,
        };
    }

    private applyPose(actor: DieActor): void {
        const root = actor.die.root;
        const hover = actor.hover;
        root.position.copy(actor.pose.position);
        root.position.z = hover * 40;
        const pulse = actor.pulse ? 1 + 0.08 * Math.sin(actor.pulseTime * 6) : 1;
        root.scale.setScalar(actor.pose.scale * (1 + hover * 0.14) * pulse);
        if (hover > 0) {
            const tilt = new Quaternion().setFromEuler(new Euler(-0.18 * hover, 0.22 * hover, 0));
            root.quaternion.copy(tilt.multiply(actor.pose.quaternion));
        } else {
            root.quaternion.copy(actor.pose.quaternion);
        }
    }

    private animate(actor: DieActor, to: Pose, options: { duration: number; lift: number; delay: number; ease: (t: number) => number; }): Promise<void> {
        actor.motion?.done();
        return new Promise((resolve) => {
            actor.motion = {
                from: { position: actor.pose.position.clone(), quaternion: actor.pose.quaternion.clone(), scale: actor.pose.scale },
                to,
                lift: options.lift,
                duration: Math.max(0.01, options.duration),
                ease: options.ease,
                elapsed: -options.delay,
                done: () => {
                    actor.motion = null;
                    resolve();
                },
            };
            this.dirty = true;
        });
    }

    private advanceMotion(actor: DieActor, dt: number): void {
        const motion = actor.motion!;
        motion.elapsed += dt;
        if (motion.elapsed < 0) return;
        const t = Math.min(1, motion.elapsed / motion.duration);
        const k = motion.ease(t);
        const { from, to } = motion;
        actor.pose.position.lerpVectors(from.position, to.position, k);
        actor.pose.position.y += Math.sin(Math.PI * k) * motion.lift;
        actor.pose.quaternion.slerpQuaternions(from.quaternion, to.quaternion, k);
        actor.pose.scale = lerp(from.scale, to.scale, k) * (1 + Math.sin(Math.PI * k) * 0.18);
        if (t >= 1) {
            actor.pose = { position: to.position.clone(), quaternion: to.quaternion.clone(), scale: to.scale };
            motion.done();
        }
    }
}

//---------------------------------------------------------------------------

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function easeInCubic(t: number): number {
    return t * t * t;
}

function hash(text: string): number {
    let value = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        value ^= text.charCodeAt(index);
        value = Math.imul(value, 16777619);
    }
    return value >>> 0;
}
