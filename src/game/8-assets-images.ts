import { Assets, Spritesheet, type SpritesheetData, type Texture } from "pixi.js";
import acolyteAttackData from "../../assets/characters/acolyte_attack_sprites/acolyte_attack.json";
import acolyteAttack from "../../assets/characters/acolyte_attack_sprites/acolyte_attack_atlas.webp";
import acolyteIdleData from "../../assets/characters/acolyte_idle_sprites/acolyte_idle.json";
import acolyteIdle from "../../assets/characters/acolyte_idle_sprites/acolyte_idle_atlas.webp";
import wardenAttackData from "../../assets/characters/warden_attack_sprites/warden_attack.json";
import wardenAttack from "../../assets/characters/warden_attack_sprites/warden_attack_atlas.webp";
import wardenIdleData from "../../assets/characters/warden_idle_sprites/warden_idle.json";
import wardenIdle from "../../assets/characters/warden_idle_sprites/warden_idle_atlas.webp";
import limestone from "../../assets/dice/limestone.webp";
import obsidian from "../../assets/dice/obsidian.webp";
import location from "../../assets/environment/location_cathedral.webp";
import far from "../../assets/environment/parallax_far.webp";
import mid from "../../assets/environment/parallax_mid.webp";
import near from "../../assets/environment/parallax_near.webp";
import cardFrame from "../../assets/ui/action_card_frame.webp";
import button from "../../assets/ui/button_plate_clean.webp";
import buttonOrnament from "../../assets/ui/button_ornament.webp";
import guardArt from "../../assets/ui/cards/guard.webp";
import hymnArt from "../../assets/ui/cards/hymn.webp";
import judgmentArt from "../../assets/ui/cards/judgment.webp";
import recklessArt from "../../assets/ui/cards/reckless.webp";
import strikeArt from "../../assets/ui/cards/strike.webp";
import banner from "../../assets/ui/dialogue_banner.webp";
import tray from "../../assets/ui/dice_tray.webp";
import iconAttack from "../../assets/ui/icons/attack.webp";
import iconCrush from "../../assets/ui/icons/crush.webp";
import iconFallen from "../../assets/ui/icons/fallen.webp";
import iconGuard from "../../assets/ui/icons/guard.webp";
import iconHost from "../../assets/ui/icons/host.webp";
import iconHymn from "../../assets/ui/icons/hymn.webp";
import iconJudgment from "../../assets/ui/icons/judgment.webp";
import iconLocked from "../../assets/ui/icons/locked.webp";
import iconReckless from "../../assets/ui/icons/reckless.webp";
import panel from "../../assets/ui/panel_frame.webp";
import logo from "../../assets/ui/title_logo.webp";
import { type ActionKind } from "../modules/9-types";

const IMAGES = {
    far,
    mid,
    near,
    location,
    logo,
    button,
    buttonOrnament,
    panel,
    banner,
    cardFrame,
    tray,
    limestone,
    obsidian,
    strikeArt,
    guardArt,
    hymnArt,
    recklessArt,
    judgmentArt,
    iconAttack,
    iconGuard,
    iconHymn,
    iconReckless,
    iconJudgment,
    iconCrush,
    iconFallen,
    iconHost,
    iconLocked,
} as const;

export type ImageKey = keyof typeof IMAGES;

//---------------------------------------------------------------------------

const SHEETS = {
    acolyteIdle: { url: acolyteIdle, data: acolyteIdleData },
    acolyteAttack: { url: acolyteAttack, data: acolyteAttackData },
    wardenIdle: { url: wardenIdle, data: wardenIdleData },
    wardenAttack: { url: wardenAttack, data: wardenAttackData },
} as const;

export type SheetKey = keyof typeof SHEETS;

export interface Animation {
    readonly frames: Texture[];
    readonly fps: number;
}

export type IconName = 'attack' | 'guard' | 'hymn' | 'reckless' | 'judgment' | 'crush' | 'fallen' | 'host' | 'locked';

const ICON_KEYS: Record<IconName, ImageKey> = {
    attack: 'iconAttack',
    guard: 'iconGuard',
    hymn: 'iconHymn',
    reckless: 'iconReckless',
    judgment: 'iconJudgment',
    crush: 'iconCrush',
    fallen: 'iconFallen',
    host: 'iconHost',
    locked: 'iconLocked',
};

const CARD_ART: Record<ActionKind, ImageKey> = {
    strike: 'strikeArt',
    guard: 'guardArt',
    hymn: 'hymnArt',
    reckless: 'recklessArt',
    judgment: 'judgmentArt',
};

export const ACTION_ICON: Record<ActionKind, IconName> = {
    strike: 'attack',
    guard: 'guard',
    hymn: 'hymn',
    reckless: 'reckless',
    judgment: 'judgment',
};

//---------------------------------------------------------------------------

const textures = new Map<ImageKey, Texture>();
const animations = new Map<SheetKey, Animation>();

export async function loadArt(onProgress: (done: number) => void): Promise<void> {
    const keys = Object.keys(IMAGES) as ImageKey[];
    const sheetKeys = Object.keys(SHEETS) as SheetKey[];
    const urls = [...keys.map((key) => IMAGES[key]), ...sheetKeys.map((key) => SHEETS[key].url)];
    const loaded = await Assets.load<Texture>(urls, onProgress);

    for (const key of keys) {
        textures.set(key, loaded[IMAGES[key]]!);
    }

    for (const key of sheetKeys) {
        const { url, data } = SHEETS[key];
        const sheet = new Spritesheet(loaded[url]!, data as unknown as SpritesheetData);
        await sheet.parse();
        const name = Object.keys(sheet.animations)[0]!;
        animations.set(key, { frames: sheet.animations[name]!, fps: data.meta.frameRate });
    }
}

//---------------------------------------------------------------------------

export function texture(key: ImageKey): Texture {
    const found = textures.get(key);
    if (!found) throw new Error(`Texture ${key} is not loaded`);
    return found;
}

export function animation(key: SheetKey): Animation {
    const found = animations.get(key);
    if (!found) throw new Error(`Animation ${key} is not loaded`);
    return found;
}

export function icon(name: IconName): Texture {
    return texture(ICON_KEYS[name]);
}

export function cardArt(kind: ActionKind): Texture {
    return texture(CARD_ART[kind]);
}

/** The decoded picture behind a texture, for drawing into a 2D canvas. */
export function imageOf(key: ImageKey): CanvasImageSource & { width: number; height: number; } {
    return texture(key).source.resource as CanvasImageSource & { width: number; height: number; };
}

export const TRAY_URL: string = tray;
