import { Texture } from "pixi.js";

//---------------------------------------------------------------------------

const cache = new Map<string, Texture>();

function painted(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Texture {
    const existing = cache.get(key);
    if (existing) return existing;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d')!);
    const texture = Texture.from(canvas);
    cache.set(key, texture);
    return texture;
}

//---------------------------------------------------------------------------

/** Where the dark middle of a framed image may be cut away, in source pixels from its edges. */
export interface Hollow {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
}

/**
 * A copy of a framed image with its dark middle cut out, so a fill drawn beneath reaches the frame exactly.
 * The cut floods out from `seed` (a dark pixel, the centre by default) and never leaves the rounded `hollow` rectangle.
 */
export function hollowTexture(
    key: string,
    image: CanvasImageSource & { width: number; height: number; },
    hollow: Hollow,
    seed = { x: image.width >> 1, y: image.height >> 1 },
): Texture {
    const { width, height } = image;
    return painted(key, width, height, (ctx) => {
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, width, height);
        const data = pixels.data;
        const right = width - hollow.x;
        const bottom = height - hollow.y;
        const within = (x: number, y: number): boolean => {
            if (x < hollow.x || x >= right || y < hollow.y || y >= bottom) return false;
            const cx = Math.min(Math.max(x, hollow.x + hollow.radius), right - hollow.radius);
            const cy = Math.min(Math.max(y, hollow.y + hollow.radius), bottom - hollow.radius);
            return (x - cx) ** 2 + (y - cy) ** 2 <= hollow.radius ** 2;
        };
        const luma = (p: number): number => data[p * 4]! * 0.3 + data[p * 4 + 1]! * 0.59 + data[p * 4 + 2]! * 0.11;
        const cleared = new Uint8Array(width * height);
        const seen = new Uint8Array(width * height);
        const start = seed.y * width + seed.x;
        const stack = [start];
        seen[start] = 1;
        while (stack.length > 0) {
            const p = stack.pop()!;
            const l = luma(p);
            if (l >= HOLLOW_LUMA) {
                if (l < RIM_LUMA) data[p * 4 + 3] = Math.round(data[p * 4 + 3]! * ((l - HOLLOW_LUMA) / (RIM_LUMA - HOLLOW_LUMA)));
                continue;
            }
            data[p * 4 + 3] = 0;
            cleared[p] = 1;
            const x = p % width;
            const y = (p - x) / width;
            for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
                const n = ny * width + nx;
                if (seen[n] || !within(nx, ny) || data[n * 4 + 3]! < 200) continue;
                seen[n] = 1;
                stack.push(n);
            }
        }
        // Bright specks in the stone's grain stop the flood; any pixel walled in by cut pixels goes too.
        for (let pass = 0; pass < 2; pass += 1) {
            for (let y = 1; y < height - 1; y += 1) {
                for (let x = 1; x < width - 1; x += 1) {
                    const p = y * width + x;
                    if (cleared[p] || !within(x, y)) continue;
                    const around = cleared[p - 1]! + cleared[p + 1]! + cleared[p - width]! + cleared[p + width]!;
                    if (around < 3) continue;
                    data[p * 4 + 3] = 0;
                    cleared[p] = 1;
                }
            }
        }
        ctx.putImageData(pixels, 0, 0);
    });
}

/** Pixels darker than this are the plate's middle; up to `RIM_LUMA` they fade, as the frame's soft inner rim. */
const HOLLOW_LUMA = 52;
const RIM_LUMA = 96;

//---------------------------------------------------------------------------

/** White radial falloff, for light, glow and sparks. Tint it. */
export function glowTexture(): Texture {
    return painted('glow', 256, 256, (ctx) => {
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)');
        gradient.addColorStop(0.6, 'rgba(255,255,255,0.12)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
    });
}

/** A blurred rounded rectangle for nine-slice halos behind buttons and cards. */
export function softRectTexture(): Texture {
    return painted('soft-rect', 192, 192, (ctx) => {
        ctx.filter = 'blur(22px)';
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(56, 56, 80, 80, 24);
        ctx.fill();
    });
}

export const SOFT_RECT_BORDER = 80;

/** Dark edges around the frame so the eye stays on the middle of the nave. */
export function vignetteTexture(): Texture {
    return painted('vignette', 960, 540, (ctx) => {
        const gradient = ctx.createRadialGradient(480, 250, 160, 480, 270, 620);
        gradient.addColorStop(0, 'rgba(4,4,10,0)');
        gradient.addColorStop(0.65, 'rgba(4,4,10,0.25)');
        gradient.addColorStop(1, 'rgba(4,4,10,0.85)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 960, 540);
    });
}

/** Soft drifting cloud, tiled behind the roster and over the nave floor. */
export function fogTexture(): Texture {
    return painted('fog', 512, 256, (ctx) => {
        let seed = 7;
        const random = (): number => {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
        };
        for (let index = 0; index < 70; index += 1) {
            const x = random() * 512;
            const y = 60 + random() * 150;
            const radius = 40 + random() * 90;
            const alpha = 0.05 + random() * 0.05;
            for (const dx of [-512, 0, 512]) {
                const gradient = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, radius);
                gradient.addColorStop(0, `rgba(190,200,255,${alpha})`);
                gradient.addColorStop(1, 'rgba(190,200,255,0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x + dx - radius, y - radius, radius * 2, radius * 2);
            }
        }
    });
}

/** A vertical gradient strip from transparent to black, stretched for fades and bars. */
export function fadeTexture(): Texture {
    return painted('fade', 4, 256, (ctx) => {
        const gradient = ctx.createLinearGradient(0, 0, 0, 256);
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 4, 256);
    });
}
