import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { type D12Geometry } from "./d12-geometry";
import { ATLAS_COLUMNS, ATLAS_ROWS, type DieStyle, type FaceAtlas } from "./face-atlas";

//---------------------------------------------------------------------------

export interface DieLook {
    readonly style: DieStyle;
    /** Colour of the metal rim. Acolytes differ by palette; the warden's dice are dark silver. */
    readonly trim: number;
}

/** A stone d12 with metal-capped edges and a number cut into every face. */
export class D12Die {
    readonly root = new Group();
    private readonly faceMaterial: MeshStandardMaterial;
    private readonly trimMaterial: MeshStandardMaterial;
    private readonly baseTrim: Color;
    /** Without a glow map this tints the whole face; with one, it lights only the numerals. */
    private readonly faceEmissive: Color;

    constructor(shape: BufferGeometry, atlas: FaceAtlas, look: DieLook) {
        this.faceEmissive = atlas.glow ? new Color(0.95, 0.88, 1) : new Color(0, 0, 0);
        this.faceMaterial = new MeshStandardMaterial({
            map: atlas.map,
            bumpMap: atlas.bump,
            bumpScale: 1.6,
            roughnessMap: atlas.surface,
            metalnessMap: atlas.surface,
            roughness: 1,
            metalness: 1,
            envMapIntensity: look.style === 'warden' ? 0.5 : 0.9,
            emissiveMap: atlas.glow,
            emissive: this.faceEmissive.clone(),
        });
        this.baseTrim = new Color(look.trim);
        this.trimMaterial = new MeshStandardMaterial({
            color: this.baseTrim.clone(),
            metalness: 1,
            roughness: look.style === 'warden' ? 0.28 : 0.34,
            envMapIntensity: 1.25,
        });
        const mesh = new Mesh(shape, [this.faceMaterial, this.trimMaterial]);
        mesh.castShadow = true;
        this.root.add(mesh);
    }

    /** 0 is untouched, 1 is the strongest highlight. */
    setGlow(amount: number): void {
        const glow = Math.max(0, Math.min(1, amount));
        this.trimMaterial.emissive.setRGB(0.55 * glow, 0.38 * glow, 0.12 * glow);
        this.faceMaterial.emissive.copy(this.faceEmissive).add(new Color(0.12 * glow, 0.1 * glow, 0.06 * glow));
    }

    /** Darkens a die that cannot pay for the chosen card. */
    setDim(dim: boolean): void {
        this.faceMaterial.color.setScalar(dim ? 0.42 : 1);
        this.faceMaterial.emissiveIntensity = dim ? 0.4 : 1;
        this.trimMaterial.color.copy(this.baseTrim).multiplyScalar(dim ? 0.45 : 1);
    }

    dispose(): void {
        this.faceMaterial.dispose();
        this.trimMaterial.dispose();
        this.root.removeFromParent();
    }
}

//---------------------------------------------------------------------------

/**
 * Faces are inset pentagons (material 0, mapped into the atlas). Between them, rounded bands
 * and corner caps form the rim (material 1), with normals blended so the metal reads as curved.
 */
export function buildDieGeometry(d12: D12Geometry, inset = 0.15, bands = 3): BufferGeometry {
    const facePositions: number[] = [];
    const faceNormals: number[] = [];
    const faceUvs: number[] = [];
    const rimPositions: number[] = [];
    const rimNormals: number[] = [];

    const inner = (face: number, vertex: number): Vector3 => {
        const { center } = d12.faces[face]!;
        return d12.vertices[vertex]!.clone().sub(center).multiplyScalar(1 - inset).add(center);
    };

    const innerRadius = d12.faceRadius * (1 - inset);
    const uvOf = (faceIndex: number, point: Vector3): [number, number] => {
        const face = d12.faces[faceIndex]!;
        const offset = point.clone().sub(face.center);
        const u = 0.5 + (offset.dot(face.right) / innerRadius) * 0.5 * 0.98;
        const v = 0.5 + (offset.dot(face.up) / innerRadius) * 0.5 * 0.98;
        const column = faceIndex % ATLAS_COLUMNS;
        const row = Math.floor(faceIndex / ATLAS_COLUMNS);
        return [(column + u) / ATLAS_COLUMNS, 1 - (row + 1 - v) / ATLAS_ROWS];
    };

    const pushTriangle = (
        positions: number[],
        normals: number[],
        points: [Vector3, Vector3, Vector3],
        pointNormals: [Vector3, Vector3, Vector3],
        uvs?: { list: number[]; values: [[number, number], [number, number], [number, number]]; },
    ): void => {
        let order = [0, 1, 2];
        const [a, b, c] = points;
        const facing = new Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        const centroid = a.clone().add(b).add(c);
        if (facing.dot(centroid) < 0) order = [0, 2, 1];
        for (const index of order) {
            const point = points[index]!;
            const normal = pointNormals[index]!;
            positions.push(point.x, point.y, point.z);
            normals.push(normal.x, normal.y, normal.z);
            if (uvs) uvs.list.push(...uvs.values[index]!);
        }
    };

    d12.faces.forEach((face) => {
        const ring = face.corners.map((vertex) => inner(face.index, vertex));
        const centerUv = uvOf(face.index, face.center);
        ring.forEach((point, slot) => {
            const next = ring[(slot + 1) % ring.length]!;
            pushTriangle(facePositions, faceNormals, [face.center, point, next], [face.normal, face.normal, face.normal], {
                list: faceUvs,
                values: [centerUv, uvOf(face.index, point), uvOf(face.index, next)],
            });
        });
    });

    /** A point on the rounded band where faces `a` and `b` meet, at the end of their shared edge near `vertex`. */
    const bandPoint = (a: number, b: number, vertex: number, step: number): { point: Vector3; normal: Vector3; } => {
        const low = Math.min(a, b);
        const high = Math.max(a, b);
        const t = (a === low ? step : bands - step) / bands;
        const from = inner(low, vertex);
        const to = inner(high, vertex);
        const lowNormal = d12.faces[low]!.normal;
        const highNormal = d12.faces[high]!.normal;
        const middle = lowNormal.clone().add(highNormal).normalize();
        const chordMid = from.clone().add(to).multiplyScalar(0.5);
        const bulge = d12.vertices[vertex]!.clone().sub(chordMid).dot(middle) * 0.42;
        const point = from.clone().lerp(to, t).addScaledVector(middle, bulge * Math.sin(Math.PI * t));
        const normal = lowNormal.clone().lerp(highNormal, t).normalize();
        return { point, normal };
    };

    const edges = new Map<string, { a: number; b: number; v0: number; v1: number; }>();
    for (const face of d12.faces) {
        face.corners.forEach((v0, slot) => {
            const v1 = face.corners[(slot + 1) % face.corners.length]!;
            const key = v0 < v1 ? `${v0}-${v1}` : `${v1}-${v0}`;
            if (edges.has(key)) return;
            const other = d12.faces.find((candidate) => candidate !== face && candidate.corners.includes(v0) && candidate.corners.includes(v1));
            if (other) edges.set(key, { a: face.index, b: other.index, v0, v1 });
        });
    }
    for (const { a, b, v0, v1 } of edges.values()) {
        for (let step = 0; step < bands; step += 1) {
            const p00 = bandPoint(a, b, v0, step);
            const p01 = bandPoint(a, b, v0, step + 1);
            const p10 = bandPoint(a, b, v1, step);
            const p11 = bandPoint(a, b, v1, step + 1);
            pushTriangle(rimPositions, rimNormals, [p00.point, p01.point, p11.point], [p00.normal, p01.normal, p11.normal]);
            pushTriangle(rimPositions, rimNormals, [p00.point, p11.point, p10.point], [p00.normal, p11.normal, p10.normal]);
        }
    }

    d12.vertices.forEach((vertex, vertexIndex) => {
        const outward = vertex.clone().normalize();
        const touching = d12.faces.filter((face) => face.corners.includes(vertexIndex));
        const helper = new Vector3().crossVectors(outward, Math.abs(outward.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)).normalize();
        const side = new Vector3().crossVectors(outward, helper);
        touching.sort((p, q) => {
            const angle = (face: typeof p): number => Math.atan2(face.normal.dot(side), face.normal.dot(helper));
            return angle(p) - angle(q);
        });
        const ring: { point: Vector3; normal: Vector3; }[] = [];
        touching.forEach((face, slot) => {
            const next = touching[(slot + 1) % touching.length]!;
            for (let step = 0; step < bands; step += 1) ring.push(bandPoint(face.index, next.index, vertexIndex, step));
        });
        const base = new Vector3();
        for (const face of touching) base.add(inner(face.index, vertexIndex));
        base.multiplyScalar(1 / touching.length);
        const cap = base.clone().addScaledVector(outward, vertex.clone().sub(base).dot(outward) * 0.5);
        ring.forEach((entry, slot) => {
            const next = ring[(slot + 1) % ring.length]!;
            pushTriangle(rimPositions, rimNormals, [cap, entry.point, next.point], [outward, entry.normal, next.normal]);
        });
    });

    const geometry = new BufferGeometry();
    const positions = [...facePositions, ...rimPositions];
    const normals = [...faceNormals, ...rimNormals];
    const uvs = [...faceUvs, ...new Array((rimPositions.length / 3) * 2).fill(0)];
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.addGroup(0, facePositions.length / 3, 0);
    geometry.addGroup(facePositions.length / 3, rimPositions.length / 3, 1);
    geometry.computeBoundingSphere();
    return geometry;
}
