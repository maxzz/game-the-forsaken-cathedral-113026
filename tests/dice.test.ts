import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { buildD12, facingFace, presentFace, symmetryCarrying } from "../src/dice/d12-geometry";
import { mulberry32, simulateThrow, type ThrowRequest } from "../src/dice/throw-simulation";

const geometry = buildD12(1);

describe('d12 geometry', () => {
    it('has 20 corners and 12 pentagons', () => {
        expect(geometry.vertices).toHaveLength(20);
        expect(geometry.faces).toHaveLength(12);
        for (const face of geometry.faces) expect(face.corners).toHaveLength(5);
    });

    it('builds flat regular pentagons, three meeting at every corner', () => {
        for (const face of geometry.faces) {
            const corners = face.corners.map((index) => geometry.vertices[index]!);
            for (const corner of corners) expect(corner.dot(face.normal)).toBeCloseTo(geometry.inradius, 6);
            const sides = corners.map((corner, index) => corner.distanceTo(corners[(index + 1) % 5]!));
            for (const side of sides) expect(side).toBeCloseTo(sides[0]!, 6);
        }
        geometry.vertices.forEach((_, index) => {
            expect(geometry.faces.filter((face) => face.corners.includes(index))).toHaveLength(3);
        });
    });

    it('numbers every face 1 to 12 with opposite faces summing to 13', () => {
        expect(geometry.faces.map((face) => face.value).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        for (const face of geometry.faces) {
            const opposite = geometry.faces.find((other) => other.normal.dot(face.normal) < -0.999);
            expect(opposite && face.value + opposite.value).toBe(13);
        }
    });

    it('winds every face counter-clockwise from outside', () => {
        for (const face of geometry.faces) {
            const [a, b, c] = face.corners.map((index) => geometry.vertices[index]!);
            const normal = new Vector3().crossVectors(b!.clone().sub(a!), c!.clone().sub(a!));
            expect(normal.dot(face.normal)).toBeGreaterThan(0);
        }
    });

    it('finds a symmetry that carries any face onto any other', () => {
        for (const from of geometry.faces) {
            for (const to of geometry.faces) {
                const rotation = symmetryCarrying(geometry, from, to);
                expect(from.normal.clone().applyQuaternion(rotation).dot(to.normal)).toBeCloseTo(1, 6);
            }
        }
    });

    it('presents a face to the viewer', () => {
        for (const face of geometry.faces) {
            const shown = facingFace(geometry, presentFace(face), new Vector3(0, 0, 1));
            expect(shown.face.value).toBe(face.value);
            expect(shown.alignment).toBeCloseTo(1, 6);
        }
    });
});

describe('throw simulation', () => {
    const tray = { halfWidth: 7.6, halfDepth: 3.4 };

    it('lands every die flat on the value the rules chose', () => {
        for (const seed of [1, 7, 42, 2026]) {
            const random = mulberry32(seed);
            const requests: ThrowRequest[] = [
                { key: 'a', value: 1 + Math.floor(random() * 12), side: 'left' },
                { key: 'b', value: 1 + Math.floor(random() * 12), side: 'left' },
                { key: 'c', value: 1 + Math.floor(random() * 12), side: 'right' },
                { key: 'd', value: 12, side: 'right' },
            ];
            const plan = simulateThrow(requests, geometry, tray, random);
            expect(plan.tracks).toHaveLength(requests.length);
            plan.tracks.forEach((track, index) => {
                const at = (plan.frameCount - 1) * 4;
                const end = new Quaternion(track.rotations[at], track.rotations[at + 1], track.rotations[at + 2], track.rotations[at + 3]);
                const top = facingFace(geometry, end);
                expect(top.face.value).toBe(requests[index]!.value);
                expect(top.alignment).toBeGreaterThan(0.98);
            });
        }
    });

    it('replays exactly from the same seed', () => {
        const requests: ThrowRequest[] = [{ key: 'a', value: 7, side: 'left' }];
        const first = simulateThrow(requests, geometry, tray, mulberry32(9));
        const second = simulateThrow(requests, geometry, tray, mulberry32(9));
        expect(Array.from(second.tracks[0]!.positions)).toEqual(Array.from(first.tracks[0]!.positions));
    });

    it('fits eleven dice, the most a four-acolyte round can throw', () => {
        const random = mulberry32(11);
        const requests: ThrowRequest[] = Array.from({ length: 11 }, (_, index) => ({
            key: `d${index}`,
            value: 1 + (index % 12),
            side: index < 8 ? 'left' : 'right',
        }));
        const plan = simulateThrow(requests, geometry, tray, random);
        plan.tracks.forEach((track, index) => {
            const at = (plan.frameCount - 1) * 4;
            const end = new Quaternion(track.rotations[at], track.rotations[at + 1], track.rotations[at + 2], track.rotations[at + 3]);
            expect(facingFace(geometry, end).face.value).toBe(requests[index]!.value);
        });
    });
});
