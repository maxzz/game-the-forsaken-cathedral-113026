import { type Container } from "pixi.js";
import { type DiceLayer } from "../dice/1-container-dice-layer";
import { type Store } from "../game/store";
import { type Viewport } from "../game/viewport";
import { type AppState, type Command } from "../modules/9-types";

export interface SceneContext {
    readonly store: Store;
    readonly viewport: Viewport;
    /** DOM layer over the canvas, for text inputs. */
    readonly overlay: HTMLElement;
    readonly dice: DiceLayer;
}

export interface Scene {
    readonly view: Container;
    onState(next: AppState, previous: AppState, command: Command): void;
    tick(seconds: number): void;
    /** Enter or Space: the scene's main action, if one is available. */
    primary(): void;
    /** Digit keys and other shortcuts. */
    hotkey(key: string): void;
    /** Horizontal pointer position across the stage, -1..1, or null when it leaves. */
    setPointer(value: number | null): void;
    destroy(): void;
}

export type SceneKey = 'roster' | 'combat' | 'ending';

//---------------------------------------------------------------------------

export function sceneKeyOf(state: AppState): SceneKey {
    if (state.screen === 'roster') return 'roster';
    return state.game.phase === 'ending' ? 'ending' : 'combat';
}
