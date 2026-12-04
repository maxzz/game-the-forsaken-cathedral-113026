import { CanvasTexture, NoColorSpace, SRGBColorSpace, type Texture } from "three";
import { type D12Geometry } from "./d12-geometry";

export type DieStyle = 'acolyte' | 'warden';

export const ATLAS_COLUMNS = 4;
export const ATLAS_ROWS = 3;
const CELL = 512;

export interface FaceAtlas {
    readonly map: Texture;
    readonly bump: Texture;
    /** Roughness in green, metalness in blue, as three.js reads them. */
    readonly surface: Texture;
    /** Light the numerals give off themselves, so they read in any lighting; null for painted numerals. */
    readonly glow: Texture | null;
}

interface StyleSpec {
    readonly stoneFilter: string;
    readonly ink: readonly [string, string, string];
    /** Drawn under the fill in the ink's own darkness, so the strokes read heavier than the font. */
    readonly inkEdge: string;
    readonly inkEdgeWidth: number;
    readonly glow: string | null;
    readonly stoneRoughness: number;
    readonly inkRoughness: number;
    readonly inkMetalness: number;
}

/** Pale stone takes near-black ink; dark obsidian takes pale numerals that also glow. */
const STYLES: Record<DieStyle, StyleSpec> = {
    acolyte: {
        stoneFilter: 'sepia(0.6) brightness(0.8) contrast(1.15) saturate(0.9)',
        ink: ['#3d140b', '#240a05', '#140402'],
        inkEdge: 'rgba(24, 8, 4, 0.95)',
        inkEdgeWidth: 7,
        glow: null,
        stoneRoughness: 0.78,
        inkRoughness: 0.5,
        inkMetalness: 0,
    },
    warden: {
        stoneFilter: 'brightness(0.9) contrast(1.15) saturate(1.3)',
        ink: ['#ffffff', '#f1ecff', '#d3c8ff'],
        inkEdge: 'rgba(8, 4, 20, 0.95)',
        inkEdgeWidth: 8,
        glow: 'rgba(196, 160, 255, 0.95)',
        stoneRoughness: 0.64,
        inkRoughness: 0.3,
        inkMetalness: 0,
    },
};

//---------------------------------------------------------------------------

/** Face `i` of the geometry is painted into cell `i`, read left to right, top to bottom. */
export function paintFaceAtlas(style: DieStyle, stone: CanvasImageSource & { width: number; height: number; }, geometry: D12Geometry): FaceAtlas {
    const spec = STYLES[style];
    const color = createCanvas();
    const bump = createCanvas();
    const surface = createCanvas();
    const glow = spec.glow ? createCanvas() : null;
    const colorCtx = color.getContext('2d')!;
    const bumpCtx = bump.getContext('2d')!;
    const surfaceCtx = surface.getContext('2d')!;
    const glowCtx = glow?.getContext('2d') ?? null;
    bumpCtx.fillStyle = '#ffffff';
    bumpCtx.fillRect(0, 0, bump.width, bump.height);
    surfaceCtx.fillStyle = `rgb(0, ${Math.round(spec.stoneRoughness * 255)}, 0)`;
    surfaceCtx.fillRect(0, 0, surface.width, surface.height);
    if (glowCtx) {
        glowCtx.fillStyle = '#000000';
        glowCtx.fillRect(0, 0, glow!.width, glow!.height);
    }

    for (const face of geometry.faces) {
        const x = (face.index % ATLAS_COLUMNS) * CELL;
        const y = Math.floor(face.index / ATLAS_COLUMNS) * CELL;
        paintStone(colorCtx, stone, spec, face.index, x, y);
        const glyph = layoutGlyph(colorCtx, face.value, x + CELL / 2, y + CELL / 2);
        paintNumber(colorCtx, glyph, spec);
        paintBump(bumpCtx, glyph);
        paintSurface(surfaceCtx, glyph, spec);
        if (glowCtx) paintGlow(glowCtx, glyph, spec.glow!);
    }

    return {
        map: toTexture(color, true),
        bump: toTexture(bump, false),
        surface: toTexture(surface, false),
        glow: glow ? toTexture(glow, true) : null,
    };
}

function createCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = CELL * ATLAS_COLUMNS;
    canvas.height = CELL * ATLAS_ROWS;
    return canvas;
}

function toTexture(canvas: HTMLCanvasElement, color: boolean): Texture {
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
}

function paintStone(
    ctx: CanvasRenderingContext2D,
    stone: CanvasImageSource & { width: number; height: number; },
    spec: StyleSpec,
    index: number,
    x: number,
    y: number,
): void {
    const size = Math.min(stone.width, stone.height) * 0.55;
    const sx = (index * 173) % Math.max(1, stone.width - size);
    const sy = (index * 97) % Math.max(1, stone.height - size);
    ctx.save();
    ctx.filter = spec.stoneFilter;
    ctx.drawImage(stone, sx, sy, size, size, x, y, CELL, CELL);
    ctx.restore();
    const shade = ctx.createRadialGradient(x + CELL / 2, y + CELL / 2, CELL * 0.18, x + CELL / 2, y + CELL / 2, CELL * 0.52);
    shade.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    shade.addColorStop(1, 'rgba(8, 6, 18, 0.38)');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, CELL, CELL);
}

interface Glyph {
    readonly text: string;
    readonly font: string;
    readonly x: number;
    readonly baseline: number;
    readonly top: number;
    readonly bottom: number;
    readonly width: number;
    readonly size: number;
    readonly underline: boolean;
}

function layoutGlyph(ctx: CanvasRenderingContext2D, value: number, cx: number, cy: number): Glyph {
    const text = String(value);
    let size = CELL * (text.length > 1 ? 0.5 : 0.58);
    let font = `700 ${size}px Cinzel, Palatino, serif`;
    ctx.font = font;
    let metrics = ctx.measureText(text);
    /** The face's inscribed circle spans about 0.79 of a cell; two digits stay inside it. */
    const limit = CELL * 0.64;
    if (metrics.width > limit) {
        size *= limit / metrics.width;
        font = `700 ${size}px Cinzel, Palatino, serif`;
        ctx.font = font;
        metrics = ctx.measureText(text);
    }
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    const underline = value === 6 || value === 9;
    const lift = underline ? size * 0.07 : 0;
    const baseline = cy + (ascent - descent) / 2 - lift;
    return {
        text,
        font,
        x: cx,
        baseline,
        top: baseline - ascent,
        bottom: baseline + descent,
        width: metrics.width,
        size,
        underline,
    };
}

function glyphPath(ctx: CanvasRenderingContext2D, glyph: Glyph, fill: (draw: () => void) => void): void {
    ctx.font = glyph.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    fill(() => {
        ctx.fillText(glyph.text, glyph.x, glyph.baseline);
        const bar = underline(glyph);
        if (bar) ctx.fillRect(...bar);
    });
}

/** 6 and 9 carry a bar beneath so they can be told apart upside down. */
function underline(glyph: Glyph): [number, number, number, number] | null {
    if (!glyph.underline) return null;
    const width = glyph.size * 0.46;
    return [glyph.x - width / 2, glyph.bottom + glyph.size * 0.08, width, glyph.size * 0.075];
}

function paintNumber(ctx: CanvasRenderingContext2D, glyph: Glyph, spec: StyleSpec): void {
    ctx.save();
    const bar = underline(glyph);
    glyphPath(ctx, glyph, (draw) => {
        ctx.filter = 'blur(3px)';
        ctx.fillStyle = 'rgba(12, 8, 22, 0.8)';
        ctx.translate(0, 5);
        draw();
        ctx.translate(0, -5);
        ctx.filter = 'none';
        ctx.strokeStyle = spec.inkEdge;
        ctx.lineWidth = spec.inkEdgeWidth * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(glyph.text, glyph.x, glyph.baseline);
        if (bar) ctx.strokeRect(...bar);
        if (spec.glow) {
            ctx.shadowColor = spec.glow;
            ctx.shadowBlur = 18;
        }
        const gradient = ctx.createLinearGradient(0, glyph.top, 0, glyph.bottom + glyph.size * 0.2);
        gradient.addColorStop(0, spec.ink[0]);
        gradient.addColorStop(0.5, spec.ink[1]);
        gradient.addColorStop(1, spec.ink[2]);
        ctx.fillStyle = gradient;
        draw();
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
    });
    ctx.restore();
}

function paintGlow(ctx: CanvasRenderingContext2D, glyph: Glyph, color: string): void {
    ctx.save();
    glyphPath(ctx, glyph, (draw) => {
        ctx.shadowColor = color;
        ctx.shadowBlur = 22;
        ctx.fillStyle = '#ffffff';
        draw();
        ctx.shadowBlur = 0;
        draw();
    });
    ctx.restore();
}

function paintBump(ctx: CanvasRenderingContext2D, glyph: Glyph): void {
    ctx.save();
    glyphPath(ctx, glyph, (draw) => {
        ctx.filter = 'blur(2px)';
        ctx.fillStyle = '#202020';
        draw();
    });
    ctx.restore();
}

function paintSurface(ctx: CanvasRenderingContext2D, glyph: Glyph, spec: StyleSpec): void {
    ctx.save();
    glyphPath(ctx, glyph, (draw) => {
        ctx.fillStyle = `rgb(0, ${Math.round(spec.inkRoughness * 255)}, ${Math.round(spec.inkMetalness * 255)})`;
        draw();
    });
    ctx.restore();
}
