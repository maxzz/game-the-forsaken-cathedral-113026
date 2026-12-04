import { Body, ContactMaterial, ConvexPolyhedron, GSSolver, Material, Plane, Sphere, Vec3, World, type Shape } from "cannon-es";
import { Quaternion, Vector3 } from "three";
import { faceByValue, facingFace, symmetryCarrying, type D12Geometry } from "./d12-geometry";

export type ThrowSide = 'left' | 'right';

export interface ThrowRequest {
    readonly key: string;
    /** The value the game rules already chose. The die must land showing it. */
    readonly value: number;
    readonly side: ThrowSide;
}

/** Inner floor of the tray, centred on the origin, in world units. */
export interface TrayBounds {
    readonly halfWidth: number;
    readonly halfDepth: number;
}

export interface DieTrack {
    readonly key: string;
    readonly value: number;
    /** xyz per frame. */
    readonly positions: Float32Array;
    /** xyzw per frame, already turned so `value` ends on top. */
    readonly rotations: Float32Array;
}

export interface Impact {
    readonly time: number;
    readonly strength: number;
}

export interface ThrowPlan {
    readonly fps: number;
    readonly frameCount: number;
    readonly duration: number;
    readonly tracks: readonly DieTrack[];
    readonly impacts: readonly Impact[];
    readonly attempts: number;
}

const FPS = 60;
const SUBSTEPS = 4;
const MAX_SECONDS = 5;
const MIN_SECONDS = 0.9;
const SETTLE_FRAMES = 12;
const MAX_ATTEMPTS = 6;
const STACKED = 1.3;
const SETTLE_BLEND = 16;
const TAIL_FRAMES = 6;
const UP = new Vector3(0, 1, 0);

/**
 * The hull only meets the tray; dice meet each other as spheres.
 * Hull-against-hull contact is costly and lets dice come to rest leaning on one another.
 */
const GROUP_TRAY = 1;
const GROUP_HULL = 2;
const GROUP_BALL = 4;

function filtered<T extends Shape>(shape: T, group: number, mask: number): T {
    shape.collisionFilterGroup = group;
    shape.collisionFilterMask = mask;
    return shape;
}

//---------------------------------------------------------------------------

export function simulateThrow(
    requests: readonly ThrowRequest[],
    geometry: D12Geometry,
    tray: TrayBounds,
    random: () => number,
): ThrowPlan {
    let best: Recording | null = null;
    let attempts = 0;
    while (attempts < MAX_ATTEMPTS) {
        attempts += 1;
        const recording = record(requests, geometry, tray, random);
        if (!best || recording.stacked < best.stacked || (recording.stacked === best.stacked && recording.tilt < best.tilt)) {
            best = recording;
        }
        if (recording.stacked === 0) break;
    }
    if (!best) throw new Error('No throw was recorded');
    trimStillTail(best);
    settleFlat(best, geometry);
    return finish(best, requests, geometry, attempts);
}

/** Drops the frames after the last visible movement, where the solver is only waiting for sleep. */
function trimStillTail(recording: Recording): void {
    const moved = (frame: number): boolean =>
        recording.positions.some((positions, index) => {
            const a = frame * 3;
            const b = (frame - 1) * 3;
            const travel = Math.hypot(positions[a]! - positions[b]!, positions[a + 1]! - positions[b + 1]!, positions[a + 2]! - positions[b + 2]!);
            const rotations = recording.rotations[index]!;
            const dot = Math.abs(
                rotations[frame * 4]! * rotations[(frame - 1) * 4]! +
                rotations[frame * 4 + 1]! * rotations[(frame - 1) * 4 + 1]! +
                rotations[frame * 4 + 2]! * rotations[(frame - 1) * 4 + 2]! +
                rotations[frame * 4 + 3]! * rotations[(frame - 1) * 4 + 3]!,
            );
            return travel > 0.004 || 2 * Math.acos(Math.min(1, dot)) > 0.004;
        });
    let last = recording.frames - 1;
    while (last > 1 && !moved(last)) last -= 1;
    const keep = Math.min(recording.frames, last + 1 + TAIL_FRAMES);
    recording.frames = keep;
    for (const positions of recording.positions) positions.length = keep * 3;
    for (const rotations of recording.rotations) rotations.length = keep * 4;
    recording.impacts = recording.impacts.filter((impact) => impact.time <= keep / FPS);
}

/** Seeded generator so a throw can be replayed and tested. */
export function mulberry32(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface Recording {
    frames: number;
    positions: number[][];
    rotations: number[][];
    impacts: Impact[];
    /** Dice that came to rest on top of another die. */
    stacked: number;
    /** Sum of how far each die is from lying flat. */
    tilt: number;
}

function record(
    requests: readonly ThrowRequest[],
    geometry: D12Geometry,
    tray: TrayBounds,
    random: () => number,
): Recording {
    const world = new World({ gravity: new Vec3(0, -60, 0), allowSleep: true })
        ; (world.solver as GSSolver).iterations = 18;
    const diceMaterial = new Material('dice');
    const floorMaterial = new Material('floor');
    const wallMaterial = new Material('wall');
    world.addContactMaterial(new ContactMaterial(diceMaterial, floorMaterial, { friction: 0.5, restitution: 0.26 }));
    world.addContactMaterial(new ContactMaterial(diceMaterial, wallMaterial, { friction: 0.1, restitution: 0.4 }));
    world.addContactMaterial(new ContactMaterial(diceMaterial, diceMaterial, { friction: 0.18, restitution: 0.38 }));

    const floor = new Body({ mass: 0, material: floorMaterial });
    floor.addShape(filtered(new Plane(), GROUP_TRAY, GROUP_HULL));
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(floor);
    const walls: [number, number, number][] = [
        [tray.halfWidth, 0, -Math.PI / 2],
        [-tray.halfWidth, 0, Math.PI / 2],
        [0, tray.halfDepth, Math.PI],
        [0, -tray.halfDepth, 0],
    ];
    for (const [x, z, turn] of walls) {
        const wall = new Body({ mass: 0, material: wallMaterial });
        wall.addShape(filtered(new Plane(), GROUP_TRAY, GROUP_HULL));
        wall.position.set(x, 0, z);
        wall.quaternion.setFromEuler(0, turn, 0);
        world.addBody(wall);
    }

    const hull = (): ConvexPolyhedron =>
        filtered(
            new ConvexPolyhedron({
                vertices: geometry.vertices.map((vertex) => new Vec3(vertex.x, vertex.y, vertex.z)),
                faces: geometry.faces.map((face) => [...face.corners]),
            }),
            GROUP_HULL,
            GROUP_TRAY,
        );
    const ballRadius = geometry.inradius * 1.08;

    let time = 0;
    const impacts: Impact[] = [];
    const bodies = requests.map((request, index) => {
        const body = new Body({
            mass: 1,
            material: diceMaterial,
            linearDamping: 0.14,
            angularDamping: 0.24,
            allowSleep: true,
            sleepSpeedLimit: 0.3,
            sleepTimeLimit: 0.25,
        });
        body.addShape(hull());
        body.addShape(filtered(new Sphere(ballRadius), GROUP_BALL, GROUP_BALL));
        const sameSide = requests.filter((other) => other.side === request.side);
        const slot = sameSide.indexOf(request);
        placeAtSpawn(body, request.side, slot, tray, random, index);
        let lastImpact = -1;
        body.addEventListener('collide', (event: { contact: { getImpactVelocityAlongNormal(): number; }; }) => {
            const speed = Math.abs(event.contact.getImpactVelocityAlongNormal());
            if (speed < 1.4 || time - lastImpact < 0.045) return;
            lastImpact = time;
            impacts.push({ time, strength: Math.min(1, speed / 16) });
        });
        world.addBody(body);
        return body;
    });

    const positions = bodies.map(() => [] as number[]);
    const rotations = bodies.map(() => [] as number[]);
    const capture = (): void => {
        bodies.forEach((body, index) => {
            positions[index]!.push(body.position.x, body.position.y, body.position.z);
            rotations[index]!.push(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
        });
    };

    capture();
    let frames = 1;
    let calm = 0;
    const step = 1 / (FPS * SUBSTEPS);
    while (frames < FPS * MAX_SECONDS) {
        for (let sub = 0; sub < SUBSTEPS; sub += 1) {
            world.step(step);
            time += step;
        }
        capture();
        frames += 1;
        const resting = bodies.every((body) => body.sleepState === Body.SLEEPING || body.velocity.length() + body.angularVelocity.length() < 0.06);
        calm = resting ? calm + 1 : 0;
        if (calm >= SETTLE_FRAMES && time >= MIN_SECONDS) break;
    }

    let stacked = 0;
    let tilt = 0;
    for (const body of bodies) {
        const orientation = new Quaternion(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
        tilt += 1 - facingFace(geometry, orientation, UP).alignment;
        if (body.position.y > geometry.inradius * STACKED) stacked += 1;
    }
    return { frames, positions, rotations, impacts, stacked, tilt };
}

function placeAtSpawn(
    body: Body,
    side: ThrowSide,
    slot: number,
    tray: TrayBounds,
    random: () => number,
    index: number,
): void {
    const direction = side === 'left' ? 1 : -1;
    const row = slot % 3;
    const column = Math.floor(slot / 3);
    const x = direction * -(tray.halfWidth - 1.3 - column * 2.1);
    const z = (row - 1) * Math.min(2.2, tray.halfDepth * 0.62) + (random() - 0.5) * 0.4;
    body.position.set(x, 4.5 + random() * 2.5 + index * 0.15, z);
    body.velocity.set(direction * (7 + random() * 5), 1 + random() * 2, (random() - 0.5) * 5);
    const spin = new Vec3(random() - 0.5, random() - 0.5, random() - 0.5);
    spin.normalize();
    spin.scale(10 + random() * 10, spin);
    body.angularVelocity.copy(spin);
    const axis = new Vec3(random() - 0.5, random() - 0.5, random() - 0.5);
    axis.normalize();
    body.quaternion.setFromAxisAngle(axis, random() * Math.PI * 2);
}

/**
 * A die propped on a wall or a neighbour still has one face clearly highest, but the value must read
 * cleanly. Over the last frames it is eased flat, which reads as the die settling.
 */
function settleFlat(recording: Recording, geometry: D12Geometry): void {
    const last = recording.frames - 1;
    const blend = Math.min(SETTLE_BLEND, last);
    const scratch = new Quaternion();
    recording.rotations.forEach((rotations, index) => {
        const end = readQuaternion(rotations, last);
        const { face, alignment } = facingFace(geometry, end, UP);
        if (alignment > 0.9995) return;
        const worldNormal = face.normal.clone().applyQuaternion(end);
        const flat = new Quaternion().setFromUnitVectors(worldNormal, UP).multiply(end);
        const positions = recording.positions[index]!;
        const resting = positions[last * 3 + 1]! < geometry.inradius * STACKED;
        for (let frame = last - blend; frame <= last; frame += 1) {
            const t = (frame - (last - blend)) / blend;
            const eased = t * t * (3 - 2 * t);
            scratch.copy(readQuaternion(rotations, frame)).slerp(flat, eased);
            rotations.splice(frame * 4, 4, scratch.x, scratch.y, scratch.z, scratch.w);
            if (resting) {
                const y = positions[frame * 3 + 1]!;
                positions[frame * 3 + 1] = y + (geometry.inradius - y) * eased;
            }
        }
    });
}

function finish(
    recording: Recording,
    requests: readonly ThrowRequest[],
    geometry: D12Geometry,
    attempts: number,
): ThrowPlan {
    const tracks = requests.map((request, index): DieTrack => {
        const rotations = recording.rotations[index]!;
        const last = recording.frames - 1;
        const landed = facingFace(geometry, readQuaternion(rotations, last), UP).face;
        const offset = symmetryCarrying(geometry, faceByValue(geometry, request.value), landed);
        const turned = new Float32Array(rotations.length);
        const scratch = new Quaternion();
        for (let frame = 0; frame < recording.frames; frame += 1) {
            scratch.copy(readQuaternion(rotations, frame)).multiply(offset);
            turned.set([scratch.x, scratch.y, scratch.z, scratch.w], frame * 4);
        }
        return { key: request.key, value: request.value, positions: Float32Array.from(recording.positions[index]!), rotations: turned };
    });
    return {
        fps: FPS,
        frameCount: recording.frames,
        duration: (recording.frames - 1) / FPS,
        tracks,
        impacts: recording.impacts,
        attempts,
    };
}

function readQuaternion(values: ArrayLike<number>, frame: number): Quaternion {
    const at = frame * 4;
    return new Quaternion(values[at]!, values[at + 1]!, values[at + 2]!, values[at + 3]!);
}
