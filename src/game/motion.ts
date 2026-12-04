import { gsap } from "gsap";
import { type Container } from "pixi.js";

//---------------------------------------------------------------------------

const query = window.matchMedia('(prefers-reduced-motion: reduce)');

/** The handoff asks for reduced cinematics when the system asks for reduced motion. */
export function reducedMotion(): boolean {
    return query.matches;
}

export function wait(seconds: number): Promise<void> {
    return new Promise((resolve) => {
        gsap.delayedCall(Math.max(0, seconds), resolve);
    });
}

//---------------------------------------------------------------------------

/**
 * Stops every tween on `node` and its subtree. A tween left on a destroyed node throws on
 * each frame inside gsap's shared timeline, and every tween queued after it stops moving.
 */
export function killTweensDeep(node: Container): void {
    gsap.killTweensOf([node, node.position, node.scale, node.pivot, node.skew]);
    for (const child of node.children) {
        killTweensDeep(child);
    }
}

/** Destroys `node` and its subtree; always use this instead of `destroy` on anything that may be tweening. */
export function dispose(node: Container): void {
    if (node.destroyed) return;
    killTweensDeep(node);
    node.destroy({ children: true });
}

export function disposeChildren(parent: Container): void {
    for (const child of parent.removeChildren()) dispose(child);
}

//---------------------------------------------------------------------------

export function tween(target: gsap.TweenTarget, vars: gsap.TweenVars): Promise<void> {
    return new Promise((resolve) => {
        const onComplete = vars.onComplete;
        gsap.to(target, {
            ...vars,
            onComplete(this: gsap.core.Tween, ...args: unknown[]) {
                if (typeof onComplete === 'function') onComplete.apply(this, args);
                resolve();
            },
        });
    });
}
