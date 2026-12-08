// Web Audio player (extra E3): one AudioContext, decoded buffers, a music bus and an
// SFX bus under a master gain. Nothing is created, fetched or played before `unlock()`,
// which the first button press calls (browsers only start audio after a user gesture).
import { readMuted, SOUND_IDS, soundUrl, writeMuted, type AudioOut, type SfxId, type SoundId } from './sounds';

const MUSIC_LEVEL = 0.8;
/** PokeAPI cries peak at 0 dBFS (mean −8 to −15 dB); −12 dB puts them level with the effects. */
const CRY_LEVEL = 0.25;

export class AudioEngine implements AudioOut {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private readonly buffers = new Map<SoundId, AudioBuffer>();
  /** Cries by URL: a buffer, or null once loading failed (so a replay does not fetch again). */
  private readonly cries = new Map<string, AudioBuffer | null>();
  private readonly cryLoads = new Set<string>();
  private readonly sfxSources = new Set<AudioBufferSourceNode>();
  private music: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** startMusic() was called before the loop finished decoding. */
  private musicWanted = false;
  private mutedFlag: boolean;

  constructor(
    private readonly base: string,
    private readonly storage: Storage | null,
  ) {
    this.mutedFlag = readMuted(storage);
  }

  get muted(): boolean {
    return this.mutedFlag;
  }

  set muted(value: boolean) {
    this.mutedFlag = value;
    writeMuted(this.storage, value);
    // A plain value (no automation is scheduled on the master gain), so it applies at once.
    if (this.master) this.master.gain.value = value ? 0 : 1;
  }

  /** True once an AudioContext exists (for the probes: none before the first press). */
  get started(): boolean {
    return this.ctx !== null;
  }

  unlock(): void {
    if (!this.ctx) {
      const Ctor = globalThis.AudioContext;
      if (!Ctor) return; // no Web Audio: the game stays silent
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = new GainNode(ctx, { gain: this.mutedFlag ? 0 : 1 });
      this.master.connect(ctx.destination);
      this.sfxBus = new GainNode(ctx, { gain: 1 });
      this.musicBus = new GainNode(ctx, { gain: MUSIC_LEVEL });
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      void this.loadAll(ctx);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  play(id: SfxId, rate = 1): void {
    this.playBuffer(this.buffers.get(id), rate, 1);
  }

  loadCry(url: string | null): void {
    const ctx = this.ctx;
    if (!ctx || !url || this.cries.has(url) || this.cryLoads.has(url)) return;
    this.cryLoads.add(url);
    void (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        this.cries.set(url, await ctx.decodeAudioData(await res.arrayBuffer()));
      } catch (err) {
        // E.g. a browser that cannot decode OGG: that fighter stays quiet.
        this.cries.set(url, null);
        console.warn('Cry not loaded:', url, err);
      } finally {
        this.cryLoads.delete(url);
      }
    })();
  }

  playCry(url: string | null, rate = 1): void {
    if (url) this.playBuffer(this.cries.get(url) ?? undefined, rate, CRY_LEVEL);
  }

  /** One effect or cry on the SFX bus; tracked so "Пропусни" can stop it. */
  private playBuffer(buffer: AudioBuffer | undefined, rate: number, level: number): void {
    const { ctx, sfxBus } = this;
    // Muted or not decoded yet: skip it (every sound has a visual counterpart).
    if (!ctx || !sfxBus || !buffer || this.mutedFlag) return;
    const src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate });
    const gain = level === 1 ? null : new GainNode(ctx, { gain: level });
    if (gain) {
      src.connect(gain);
      gain.connect(sfxBus);
    } else {
      src.connect(sfxBus);
    }
    this.sfxSources.add(src);
    src.onended = () => {
      this.sfxSources.delete(src);
      src.disconnect();
      gain?.disconnect();
    };
    src.start();
  }

  stopSfx(): void {
    for (const src of this.sfxSources) src.stop();
    this.sfxSources.clear();
  }

  startMusic(): void {
    this.musicWanted = true;
    const { ctx, musicBus } = this;
    const buffer = this.buffers.get('battle');
    if (!ctx || !musicBus || !buffer || this.music) return;
    const gain = new GainNode(ctx, { gain: 1 });
    gain.connect(musicBus);
    const src = new AudioBufferSourceNode(ctx, { buffer, loop: true });
    src.connect(gain);
    src.start();
    this.music = { src, gain };
  }

  stopMusic(seconds: number): void {
    this.musicWanted = false;
    const { ctx, music } = this;
    if (!ctx || !music) return;
    this.music = null;
    const t = ctx.currentTime;
    music.gain.gain.setValueAtTime(music.gain.gain.value, t);
    music.gain.gain.linearRampToValueAtTime(0, t + Math.max(0.01, seconds));
    music.src.stop(t + Math.max(0.01, seconds));
    music.src.onended = () => {
      music.src.disconnect();
      music.gain.disconnect();
    };
  }

  /** Fetch and decode every sound in parallel; one that fails stays silent. */
  private async loadAll(ctx: AudioContext): Promise<void> {
    await Promise.all(
      SOUND_IDS.map(async (id) => {
        try {
          const res = await fetch(soundUrl(this.base, id));
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          this.buffers.set(id, await ctx.decodeAudioData(await res.arrayBuffer()));
        } catch (err) {
          console.warn(`Sound "${id}" not loaded:`, err);
        }
      }),
    );
    // The battle may already be running: start the loop now.
    if (this.musicWanted) this.startMusic();
  }
}
