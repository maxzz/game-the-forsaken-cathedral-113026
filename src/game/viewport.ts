export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

/** Maps the 1920×1080 design space onto the window, letterboxed and centred. */
export class Viewport {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    devicePixelRatio = 1;
    private readonly listeners = new Set<() => void>();

    update(width: number, height: number, devicePixelRatio: number): void {
        this.scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
        this.offsetX = (width - DESIGN_WIDTH * this.scale) / 2;
        this.offsetY = (height - DESIGN_HEIGHT * this.scale) / 2;
        this.devicePixelRatio = devicePixelRatio;
        for (const listener of this.listeners) listener();
    }

    /** Device pixels per design pixel, for anything rendered off-stage at the right sharpness. */
    get density(): number {
        return this.scale * this.devicePixelRatio;
    }

    toClient(x: number, y: number): { x: number; y: number; } {
        return { x: this.offsetX + x * this.scale, y: this.offsetY + y * this.scale };
    }

    onChange(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
}
