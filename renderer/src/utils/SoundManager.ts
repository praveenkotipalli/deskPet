/**
 * SoundManager - Web Audio API based sound effects with volume control.
 */
export class SoundManager {
  private context: AudioContext | null = null;
  private volume = 0.7;
  private muted = false;
  private enabled = true;

  private ensureContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
    }
    return this.context;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  play(name: string, volumeOverride?: number): void {
    if (!this.enabled || this.muted) return;

    const ctx = this.ensureContext();
    const vol = (volumeOverride ?? this.volume) * 0.3;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain);
    gain.connect(ctx.destination);

    const sounds: Record<string, { freq: number; duration: number; type: OscillatorType }> = {
      meow: { freq: 600, duration: 0.3, type: 'sine' },
      purr: { freq: 80, duration: 1.0, type: 'sawtooth' },
      sleep: { freq: 200, duration: 0.5, type: 'sine' },
      jump: { freq: 800, duration: 0.15, type: 'square' },
      angry: { freq: 300, duration: 0.4, type: 'sawtooth' },
    };

    const sound = sounds[name] || sounds.meow;
    oscillator.type = sound.type;
    oscillator.frequency.setValueAtTime(sound.freq, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(sound.freq * 0.5, ctx.currentTime + sound.duration);

    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + sound.duration);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + sound.duration);
  }
}

export const soundManager = new SoundManager();
