import { CanvasSource, Container, Sprite, Texture } from "pixi.js";
import { DESIGN_HEIGHT, DESIGN_WIDTH, type DiceWorld } from "./0-world-dice-world";

//---------------------------------------------------------------------------

/** Shows the three.js dice inside the Pixi stage as one sprite that covers the design area. */
export class DiceLayer extends Container {
    private readonly source: CanvasSource;
    private readonly sprite: Sprite;

    constructor(readonly world: DiceWorld) {
        super({ eventMode: 'none' });
        this.source = new CanvasSource({ resource: world.canvas, resolution: 1, alphaMode: 'premultiply-alpha-on-upload' });
        this.sprite = new Sprite(new Texture({ source: this.source }));
        this.sprite.width = DESIGN_WIDTH;
        this.sprite.height = DESIGN_HEIGHT;
        this.addChild(this.sprite);
    }

    /** Matches the dice canvas to the pixels the stage actually covers on screen. */
    resize(devicePixelsPerDesignPixel: number): void {
        const density = Math.min(1.6, Math.max(0.5, devicePixelsPerDesignPixel));
        const width = Math.round(DESIGN_WIDTH * density);
        const height = Math.round(DESIGN_HEIGHT * density);
        this.world.setPixelSize(width, height);
        this.source.resize(width, height, 1);
        const previous = this.sprite.texture;
        this.sprite.texture = new Texture({ source: this.source });
        previous.destroy(false);
        this.sprite.width = DESIGN_WIDTH;
        this.sprite.height = DESIGN_HEIGHT;
    }

    tick(seconds: number): void {
        this.world.update(seconds);
        if (this.world.render()) this.source.update();
    }
}
