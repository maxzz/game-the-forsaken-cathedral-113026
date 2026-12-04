import { Euler, Matrix4, Quaternion, Vector3 } from "three";

const PHI = (1 + Math.sqrt(5)) / 2;

export interface D12Face {
    readonly index: number;
    /** The number printed on this face. Opposite faces sum to 13. */
    readonly value: number;
    readonly normal: Vector3;
    readonly center: Vector3;
    /** Vertex indices, counter-clockwise when seen from outside. */
    readonly corners: readonly number[];
    /** In-plane direction the printed number reads upward along. */
    readonly up: Vector3;
    /** In-plane direction to the right of the printed number. */
    readonly right: Vector3;
}

export interface D12Geometry {
    readonly vertices: readonly Vector3[];
    readonly faces: readonly D12Face[];
    readonly circumradius: number;
    readonly inradius: number;
    /** Distance from a face centre to its corners. */
    readonly faceRadius: number;
}

/** The low value of each opposite pair, in the order the pairs are met. */
const PAIR_VALUES = [1, 5, 3, 6, 2, 4] as const;

//---------------------------------------------------------------------------

export function buildD12(circumradius = 1): D12Geometry {
    const raw: Vector3[] = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) raw.push(new Vector3(x, y, z));
    for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
            raw.push(new Vector3(0, a / PHI, b * PHI));
            raw.push(new Vector3(a / PHI, b * PHI, 0));
            raw.push(new Vector3(a * PHI, 0, b / PHI));
        }
    }
    const scale = circumradius / Math.sqrt(3);
    const vertices = raw.map((vertex) => vertex.multiplyScalar(scale));

    const normals: Vector3[] = [];
    for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
            normals.push(new Vector3(a, 0, b * PHI).normalize());
            normals.push(new Vector3(a * PHI, b, 0).normalize());
            normals.push(new Vector3(0, a * PHI, b).normalize());
        }
    }

    const values = assignValues(normals);
    const faces = normals.map((normal, index): D12Face => {
        const ranked = vertices
            .map((vertex, vertexIndex) => ({ vertexIndex, dot: vertex.dot(normal) }))
            .sort((a, b) => b.dot - a.dot)
            .slice(0, 5);
        const center = new Vector3();
        for (const { vertexIndex } of ranked) center.add(vertices[vertexIndex]!);
        center.multiplyScalar(1 / 5);
        const seed = vertices[ranked[0]!.vertexIndex]!.clone().sub(center).normalize();
        const side = new Vector3().crossVectors(normal, seed);
        const corners = ranked
            .map(({ vertexIndex }) => {
                const offset = vertices[vertexIndex]!.clone().sub(center);
                return { vertexIndex, angle: Math.atan2(offset.dot(side), offset.dot(seed)) };
            })
            .sort((a, b) => a.angle - b.angle)
            .map(({ vertexIndex }) => vertexIndex);
        const up = vertices[corners[0]!]!.clone().sub(center).normalize();
        const right = new Vector3().crossVectors(up, normal).normalize();
        return { index, value: values[index]!, normal, center, corners, up, right };
    });

    const first = faces[0]!;
    return {
        vertices,
        faces,
        circumradius,
        inradius: first.center.length(),
        faceRadius: vertices[first.corners[0]!]!.distanceTo(first.center),
    };
}

function assignValues(normals: readonly Vector3[]): number[] {
    const values = new Array<number>(normals.length).fill(0);
    let pair = 0;
    normals.forEach((normal, index) => {
        if (values[index] !== 0) return;
        const opposite = normals.findIndex((other) => other.dot(normal) < -0.999);
        const low = PAIR_VALUES[pair]!;
        pair += 1;
        values[index] = low;
        values[opposite] = 13 - low;
    });
    return values;
}

export function faceByValue(geometry: D12Geometry, value: number): D12Face {
    const face = geometry.faces.find((candidate) => candidate.value === value);
    if (!face) throw new Error(`A d12 has no face ${value}`);
    return face;
}

/** The face whose outward normal is closest to `direction` once the die is rotated by `orientation`. */
export function facingFace(
    geometry: D12Geometry,
    orientation: Quaternion,
    direction: Vector3 = new Vector3(0, 1, 0),
): { face: D12Face; alignment: number; } {
    const local = direction.clone().normalize().applyQuaternion(orientation.clone().invert());
    let best = geometry.faces[0]!;
    let alignment = -Infinity;
    for (const face of geometry.faces) {
        const dot = face.normal.dot(local);
        if (dot > alignment) {
            alignment = dot;
            best = face;
        }
    }
    return { face: best, alignment };
}

/**
 * A rotation of the solid onto itself that carries face `from` to where face `to` is.
 * Because it is a symmetry, the die looks the same in every other respect;
 * only the numbers move. This is how a physically simulated throw is made to show a chosen value.
 */
export function symmetryCarrying(geometry: D12Geometry, from: D12Face, to: D12Face): Quaternion {
    const source = faceFrame(geometry, from, 0);
    const target = faceFrame(geometry, to, 0);
    const rotation = new Matrix4().multiplyMatrices(target, source.clone().transpose());
    if (!mapsOntoItself(geometry, rotation)) throw new Error('d12 symmetry check failed');
    return new Quaternion().setFromRotationMatrix(rotation);
}

/** Orientation that turns `face` toward +Z (the viewer), number upright along +Y, then tilts it. */
export function presentFace(face: D12Face, tiltX = 0, tiltY = 0): Quaternion {
    const local = new Matrix4().makeBasis(face.right, face.up, face.normal);
    const facing = new Quaternion().setFromRotationMatrix(local.clone().transpose());
    const tilt = new Quaternion().setFromEuler(new Euler(tiltX, tiltY, 0, 'XYZ'));
    return tilt.multiply(facing);
}

function faceFrame(geometry: D12Geometry, face: D12Face, cornerSlot: number): Matrix4 {
    const corner = geometry.vertices[face.corners[cornerSlot]!]!;
    const up = corner.clone().sub(face.center).normalize();
    const right = new Vector3().crossVectors(up, face.normal).normalize();
    return new Matrix4().makeBasis(right, up, face.normal);
}

function mapsOntoItself(geometry: D12Geometry, rotation: Matrix4): boolean {
    const tolerance = geometry.circumradius * 1e-4;
    return geometry.vertices.every((vertex) => {
        const moved = vertex.clone().applyMatrix4(rotation);
        return geometry.vertices.some((other) => other.distanceTo(moved) < tolerance);
    });
}
