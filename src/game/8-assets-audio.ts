import block from "../../assets/audio/block.mp3";
import cardPick from "../../assets/audio/card_pick.mp3";
import diceClack from "../../assets/audio/dice_clack.mp3";
import diceRoll from "../../assets/audio/dice_roll.mp3";
import diceShake from "../../assets/audio/dice_shake.mp3";
import fireSlash from "../../assets/audio/fire_slash.mp3";
import heal from "../../assets/audio/heal.mp3";
import hitHalberd from "../../assets/audio/hit_halberd.mp3";
import hitSword from "../../assets/audio/hit_sword.mp3";
import holyBeam from "../../assets/audio/holy_beam.mp3";
import lock from "../../assets/audio/lock.mp3";
import musicAmbient from "../../assets/audio/music_ambient.mp3";
import stingDefeat from "../../assets/audio/sting_defeat.mp3";
import stingVictory from "../../assets/audio/sting_victory.mp3";
import uiClick from "../../assets/audio/ui_click.mp3";
import whoosh from "../../assets/audio/whoosh.mp3";

const SOUNDS = {
    block,
    cardPick,
    diceClack,
    diceRoll,
    diceShake,
    fireSlash,
    heal,
    hitHalberd,
    hitSword,
    holyBeam,
    lock,
    musicAmbient,
    stingDefeat,
    stingVictory,
    uiClick,
    whoosh,
} as const;

export type SoundName = keyof typeof SOUNDS;

export interface PlayOptions {
    readonly volume?: number;
    readonly rate?: number;
    readonly delay?: number;
    readonly pan?: number;
}

const MUTE_KEY = 'forsaken-cathedral:muted';

//---------------------------------------------------------------------------

class AudioEngine {
    private context: AudioContext | null = null;
    private master: GainNode | null = null;
    private effects: GainNode | null = null;
    private musicBus: GainNode | null = null;
    private music: { source: AudioBufferSourceNode; gain: GainNode; } | null = null;
    private wantMusic = false;
    private readonly buffers = new Map<SoundName, AudioBuffer>();
    private readonly listeners = new Set<(muted: boolean) => void>();
    muted = localStorage.getItem(MUTE_KEY) === '1';

    async load(onProgress?: (done: number) => void): Promise<void> {
        const context = this.ensureContext();
        const names = Object.keys(SOUNDS) as SoundName[];
        let done = 0;
        await Promise.all(
            names.map(async (name) => {
                try {
                    const response = await fetch(SOUNDS[name]);
                    const data = await response.arrayBuffer();
                    this.buffers.set(name, await context.decodeAudioData(data));
                } catch (error) {
                    console.warn(`Sound ${name} could not be loaded`, error);
                }
                done += 1;
                onProgress?.(done / names.length);
            }),
        );
    }

    /** Browsers only start audio after a gesture; call this from the first pointer or key press. */
    unlock(): void {
        const context = this.ensureContext();
        if (context.state === 'suspended') void context.resume();
        if (this.wantMusic && !this.music) this.startMusic();
    }

    play(name: SoundName, options: PlayOptions = {}): void {
        const context = this.context;
        const buffer = this.buffers.get(name);
        if (!context || !buffer || !this.effects || context.state !== 'running') return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = options.rate ?? 1;
        const gain = context.createGain();
        gain.gain.value = options.volume ?? 1;
        let tail: AudioNode = gain;
        if (options.pan) {
            const panner = context.createStereoPanner();
            panner.pan.value = Math.max(-1, Math.min(1, options.pan));
            gain.connect(panner);
            tail = panner;
        }
        source.connect(gain);
        tail.connect(this.effects);
        source.start(context.currentTime + (options.delay ?? 0));
    }

    startMusic(volume = 0.42): void {
        this.wantMusic = true;
        const context = this.context;
        const buffer = this.buffers.get('musicAmbient');
        if (!context || !buffer || !this.musicBus || this.music || context.state !== 'running') return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, context.currentTime);
        gain.gain.linearRampToValueAtTime(volume, context.currentTime + 4);
        source.connect(gain).connect(this.musicBus);
        source.start();
        this.music = { source, gain };
    }

    /** Lowers the ambience under a sting, then brings it back. */
    duckMusic(seconds: number): void {
        const context = this.context;
        if (!context || !this.music) return;
        const value = this.music.gain.gain;
        const now = context.currentTime;
        value.cancelScheduledValues(now);
        value.setValueAtTime(value.value, now);
        value.linearRampToValueAtTime(0.12, now + 0.4);
        value.linearRampToValueAtTime(0.42, now + seconds + 2);
    }

    setMuted(muted: boolean): void {
        this.muted = muted;
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
        if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.05);
        for (const listener of this.listeners) listener(muted);
    }

    onMuteChange(listener: (muted: boolean) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private ensureContext(): AudioContext {
        if (this.context) return this.context;
        const context = new AudioContext();
        this.master = context.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(context.destination);
        this.effects = context.createGain();
        this.effects.gain.value = 0.8;
        this.effects.connect(this.master);
        this.musicBus = context.createGain();
        this.musicBus.connect(this.master);
        this.context = context;
        return context;
    }
}

export const audio = new AudioEngine();
