import { gsap } from "gsap";
import { Container, Sprite, TilingSprite } from "pixi.js";
import { texture } from "../game/8-assets-images";
import { reducedMotion } from "../game/motion";
import { fogTexture } from "../ui/7-soft-textures";
import { Candelabra } from "./0-container-candelabra";
import { MoonBeam } from "./moon-beam";

const FAR_HEIGHT = 940;
/** Where the far hall's floor meets its back wall, as a share of the picture's height. */
const FAR_FLOOR_LINE = 0.86;
/** How far below that line the fighters' feet sit. Feet on the line read as floating against the wall. */
const FLOOR_DEPTH = 44;
const MID_HEIGHT = 960;
/** The mid pillars stand between the far wall and the fighters, so their bases sit between the two lines. */
const MID_BASE_DEPTH = 18;

interface Layer {
    readonly view: Container;
    readonly baseX: number;
    readonly travel: number;
}

//---------------------------------------------------------------------------

/**
 * The nave as three parallax layers (the handoff's baseline): far hall with the rose window,
 * mid pillars, near rubble. `back` goes behind the fighters, `front` in front of them.
 */
export class NaveBackdrop {
    readonly back = new Container();
    readonly front = new Container();
    private readonly layers: Layer[] = [];
    private readonly beam: MoonBeam;
    private readonly candles: Candelabra;
    private readonly fog: TilingSprite;
    private sway = 0;
    private pointer: number | null = null;
    private time = 0;

    constructor(groundY: number) {
        const farTexture = texture('far');
        const far = new Container();
        far.addChild(new Sprite(farTexture));
        this.beam = new MoonBeam(farTexture.width * 0.555, farTexture.height * 0.24, farTexture.height * 0.78);
        far.addChild(this.beam);
        far.scale.set(FAR_HEIGHT / farTexture.height);
        this.addLayer(this.back, far, groundY - FLOOR_DEPTH - FAR_FLOOR_LINE * FAR_HEIGHT, 30);

        this.fog = new TilingSprite({ texture: fogTexture(), width: 2400, height: 360 });
        this.fog.position.set(-240, groundY - 300);
        this.fog.tileScale.set(1.6);
        this.fog.alpha = 0.55;
        this.back.addChild(this.fog);

        const midTexture = texture('mid');
        const mid = new Sprite(midTexture);
        mid.scale.set(MID_HEIGHT / midTexture.height);
        this.addLayer(this.back, mid, groundY - MID_BASE_DEPTH - MID_HEIGHT, 70);

        const nearTexture = texture('near');
        const near = new Container();
        near.addChild(new Sprite(nearTexture));
        const w = nearTexture.width;
        const h = nearTexture.height;
        this.candles = new Candelabra(
            [
                { x: w * 0.835, y: h * 0.792 },
                { x: w * 0.865, y: h * 0.758 },
                { x: w * 0.896, y: h * 0.792 },
            ],
            w * 0.02,
        );
        near.addChild(this.candles);
        const nearScale = 2300 / w;
        near.scale.set(nearScale);
        // The tall pew sits at 73% of the picture; centring it between the fighters keeps it off the warden.
        this.addLayer(this.front, near, groundY + 96 - h * nearScale, 120, 1010 - 0.735 * 2300);
    }

    /** Thins the near layer while a fighter crosses behind the pew, so the blow stays in view. */
    setThinned(thin: boolean): void {
        gsap.to(this.front, { alpha: thin ? 0.32 : 1, duration: thin ? 0.25 : 0.5, ease: 'power2.out' });
    }

    /** Horizontal pointer position across the stage, -1..1, or null when it leaves. */
    setPointer(value: number | null): void {
        this.pointer = value;
    }

    tick(seconds: number): void {
        this.time += seconds;
        this.beam.tick(seconds);
        this.candles.tick(seconds);
        this.fog.tilePosition.x += seconds * 9;
        if (reducedMotion()) return;
        const idle = Math.sin(this.time / 0.9 / 1.6) * 0.55;
        const target = this.pointer ?? idle;
        this.sway += (target - this.sway) * Math.min(1, seconds * 3.5);
        for (const layer of this.layers) layer.view.x = layer.baseX + this.sway * layer.travel;
    }

    private addLayer(parent: Container, view: Container, y: number, travel: number, x?: number): void {
        const baseX = x ?? 960 - view.width / 2;
        view.position.set(baseX, y);
        parent.addChild(view);
        this.layers.push({ view, baseX, travel });
    }
}
