/**
 * IdleService - Detects user inactivity and triggers sleep behavior.
 * Considers both cursor movement and keyboard activity.
 */
export class IdleService {
  private lastActivityTime = Date.now();
  private idleThresholdMs: number;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private isIdle = false;
  private listeners: Array<(isIdle: boolean, idleMinutes: number) => void> = [];

  constructor(idleMinutes = 5) {
    this.idleThresholdMs = idleMinutes * 60 * 1000;
  }

  setThreshold(minutes: number): void {
    this.idleThresholdMs = minutes * 60 * 1000;
  }

  recordActivity(): void {
    const wasIdle = this.isIdle;
    this.lastActivityTime = Date.now();
    this.isIdle = false;
    if (wasIdle) {
      this.notify();
    }
  }

  start(checkIntervalMs = 10000): void {
    this.stop();
    this.intervalId = setInterval(() => this.check(), checkIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  getIdleMinutes(): number {
    return Math.floor((Date.now() - this.lastActivityTime) / 60000);
  }

  isUserIdle(): boolean {
    return this.isIdle;
  }

  onIdleChange(listener: (isIdle: boolean, idleMinutes: number) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private check(): void {
    const elapsed = Date.now() - this.lastActivityTime;
    const wasIdle = this.isIdle;
    this.isIdle = elapsed >= this.idleThresholdMs;
    if (wasIdle !== this.isIdle) {
      this.notify();
    }
  }

  private notify(): void {
    const minutes = this.getIdleMinutes();
    for (const listener of this.listeners) {
      listener(this.isIdle, minutes);
    }
  }

  destroy(): void {
    this.stop();
  }
}
