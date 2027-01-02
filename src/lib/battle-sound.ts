// Browser-only playback, invoked by gestures; no live game calls.
export type BattleSoundKind = 'hit' | 'crit' | 'block' | 'dodge';
const ROUND_CLIPS = [
  [0.15, 1.55], [2.13, 3.65], [4.13, 5.84], [6.45, 7.95], [8.55, 10.12],
  [10.62, 12.22], [12.88, 14.46], [14.99, 16.82], [17.19, 19.0], [19.41, 21.05],
] as const;

export function roundClip(round: number): readonly [number, number] | null {
  return Number.isInteger(round) && round > 0 ? ROUND_CLIPS[round - 1] ?? null : null;
}

export class BattleSound {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private voice: AudioBuffer | null = null;
  private loading: Promise<void> | null = null;
  private sources = new Set<AudioScheduledSourceNode>();
  private enabled = false;

  async enable(url: string) {
    this.enabled = true;
    this.context ??= new AudioContext();
    if (!this.output) {
      this.output = this.context.createGain();
      this.output.connect(this.context.destination);
    }
    this.output.gain.value = 0.6;
    await this.context.resume();
    this.loading ??= fetch(url).then(async (response) => {
      if (!response.ok) throw new Error('Səs yazısı yüklənmədi');
      this.voice = await this.context!.decodeAudioData(await response.arrayBuffer());
    }).catch((error: unknown) => { this.loading = null; throw error; });
    await this.loading;
    if (!this.enabled) this.mute();
  }

  mute() {
    this.enabled = false;
    if (this.context && this.output) this.output.gain.setValueAtTime(0, this.context.currentTime);
    for (const source of this.sources) { try { source.stop(); } catch { /* already ended */ } }
    this.sources.clear();
  }

  private track(source: AudioScheduledSourceNode) {
    this.sources.add(source);
    source.onended = () => { this.sources.delete(source); source.disconnect(); };
  }

  announce(round: number) {
    const clip = roundClip(round);
    if (!this.enabled || !this.context || !this.output || !this.voice || !clip) return;
    const source = this.context.createBufferSource();
    source.buffer = this.voice;
    source.connect(this.output);
    this.track(source);
    source.start(0, clip[0], clip[1] - clip[0]);
  }

  effect(kind: BattleSoundKind, delay = 0.92) {
    if (!this.enabled || !this.context || !this.output) return;
    const context = this.context;
    const at = context.currentTime + delay;
    const tone = (hz: number, end: number, duration: number, volume: number, offset = 0, type: OscillatorType = 'sine') => {
      const source = context.createOscillator();
      const gain = context.createGain();
      source.type = type;
      source.frequency.setValueAtTime(hz, at + offset);
      source.frequency.exponentialRampToValueAtTime(end, at + offset + duration);
      gain.gain.setValueAtTime(volume, at + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, at + offset + duration);
      source.connect(gain); gain.connect(this.output!);
      this.track(source);
      source.addEventListener('ended', () => gain.disconnect());
      source.start(at + offset); source.stop(at + offset + duration);
    };
    if (kind === 'block') {
      [740, 1210, 1910].forEach((hz) => tone(hz, hz * 0.85, 0.3, 0.065));
    } else if (kind === 'dodge') {
      tone(430, 95, 0.22, 0.08, 0, 'triangle');
    } else {
      tone(kind === 'crit' ? 170 : 130, 38, 0.22, 0.28);
      // Short stylized grunt, not a generated human recording.
      tone(115, 77, 0.24, 0.06, 0.06, 'sawtooth');
      tone(330, 230, 0.19, 0.035, 0.06, 'triangle');
      if (kind === 'crit') tone(900, 140, 0.18, 0.08);
    }
  }

  dispose() { this.mute(); void this.context?.close(); }
}