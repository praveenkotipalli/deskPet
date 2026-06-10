/**
 * PomodoroService - Manages work/break timer cycles.
 * Notifies pet and plugins when phases change.
 */
import { PomodoroPhase, PomodoroSettings, PomodoroState } from '../../utils/types';

export class PomodoroService {
  private state: PomodoroState = {
    phase: 'idle',
    remainingSeconds: 0,
    isRunning: false,
  };
  private settings: PomodoroSettings;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners: Array<(state: PomodoroState) => void> = [];
  private phaseEndListeners: Array<(phase: PomodoroPhase) => void> = [];

  constructor(settings: PomodoroSettings) {
    this.settings = settings;
  }

  updateSettings(settings: PomodoroSettings): void {
    this.settings = settings;
  }

  start(): void {
    if (this.state.isRunning) return;
    const phase = this.state.phase === 'idle' || this.state.phase === 'break' ? 'work' : this.state.phase;
    const minutes = phase === 'work' ? this.settings.workMinutes : this.settings.breakMinutes;

    this.state = {
      phase,
      remainingSeconds: minutes * 60,
      isRunning: true,
    };
    this.startTicking();
    this.notify();
  }

  pause(): void {
    this.state.isRunning = false;
    this.stopTicking();
    this.notify();
  }

  reset(): void {
    this.stopTicking();
    this.state = { phase: 'idle', remainingSeconds: 0, isRunning: false };
    this.notify();
  }

  getState(): PomodoroState {
    return { ...this.state };
  }

  onChange(listener: (state: PomodoroState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  onPhaseEnd(listener: (phase: PomodoroPhase) => void): () => void {
    this.phaseEndListeners.push(listener);
    return () => {
      this.phaseEndListeners = this.phaseEndListeners.filter((l) => l !== listener);
    };
  }

  private startTicking(): void {
    this.stopTicking();
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  private stopTicking(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private tick(): void {
    if (!this.state.isRunning) return;

    this.state.remainingSeconds--;
    if (this.state.remainingSeconds <= 0) {
      this.completePhase();
    }
    this.notify();
  }

  private completePhase(): void {
    const completedPhase = this.state.phase;
    this.phaseEndListeners.forEach((l) => l(completedPhase));

    if (completedPhase === 'work') {
      this.state = {
        phase: 'break',
        remainingSeconds: this.settings.breakMinutes * 60,
        isRunning: true,
      };
    } else {
      this.state = {
        phase: 'work',
        remainingSeconds: this.settings.workMinutes * 60,
        isRunning: true,
      };
    }
  }

  private notify(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  destroy(): void {
    this.stopTicking();
  }
}
