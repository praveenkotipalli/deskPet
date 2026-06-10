/**
 * InputService - Global cursor, typing with irritation tracking, and click patterns.
 */
import { screen } from 'electron';
import { CursorPosition, TypingState } from '../../utils/types';

const TYPING_GAP_MS = 1000;
const IRRITATION_START_MS = 2000;
const IRRITATION_MAX_MS = 10000;

interface ClickTracker {
  timestamps: number[];
  lastClickTime: number;
}

export class InputService {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private lastPosition = { x: 0, y: 0, time: Date.now() };
  private cursor: CursorPosition = { x: 0, y: 0, screenX: 0, screenY: 0, velocity: 0 };
  private typing: TypingState = {
    isTyping: false,
    wpm: 0,
    keysPerSecond: 0,
    irritationLevel: 0,
    continuousMs: 0,
    lastKey: '',
  };
  private sessionStart = 0;
  private keyPressCount = 0;
  private lastKeyTime = 0;
  private recentKeyTimes: number[] = [];
  private clickTracker: ClickTracker = { timestamps: [], lastClickTime: 0 };
  private cursorListeners: Array<(cursor: CursorPosition) => void> = [];
  private typingListeners: Array<(state: TypingState) => void> = [];
  private clickListeners: Array<(type: 'single' | 'double' | 'rapid') => void> = [];

  start(pollIntervalMs = 16): void {
    if (this.intervalId) return;
    this.intervalId = setInterval(() => this.poll(), pollIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private poll(): void {
    this.pollCursor();
    this.pollTyping();
  }

  private pollCursor(): void {
    const point = screen.getCursorScreenPoint();
    const now = Date.now();
    const dt = (now - this.lastPosition.time) / 1000;
    const dx = point.x - this.lastPosition.x;
    const dy = point.y - this.lastPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const velocity = dt > 0 ? distance / dt : 0;

    this.cursor = { x: point.x, y: point.y, screenX: point.x, screenY: point.y, velocity };
    this.lastPosition = { x: point.x, y: point.y, time: now };

    for (const listener of this.cursorListeners) {
      listener(this.cursor);
    }
  }

  private pollTyping(): void {
    const now = Date.now();
    if (this.typing.isTyping && now - this.lastKeyTime > TYPING_GAP_MS) {
      this.resetTyping();
    } else if (this.typing.isTyping) {
      this.typing.continuousMs = now - this.sessionStart;
      this.typing.irritationLevel = this.calcIrritation(this.typing.continuousMs);
      this.notifyTyping();
    }
  }

  getCursor(): CursorPosition {
    return { ...this.cursor };
  }

  getTypingState(): TypingState {
    return { ...this.typing };
  }

  registerKeyPress(key = '•'): void {
    const now = Date.now();
    const gap = now - this.lastKeyTime;

    if (gap > TYPING_GAP_MS || !this.typing.isTyping) {
      this.sessionStart = now;
      this.keyPressCount = 0;
      this.recentKeyTimes = [];
    }

    this.keyPressCount++;
    this.lastKeyTime = now;
    this.recentKeyTimes.push(now);
    this.recentKeyTimes = this.recentKeyTimes.filter((t) => now - t < 3000);

    const continuousMs = now - this.sessionStart;
    const elapsedMin = continuousMs / 60000;
    const wpm = elapsedMin > 0 ? Math.round(this.keyPressCount / 5 / elapsedMin) : 0;
    const keysPerSecond = this.recentKeyTimes.length / 3;

    this.typing = {
      isTyping: true,
      wpm,
      keysPerSecond,
      irritationLevel: this.calcIrritation(continuousMs),
      continuousMs,
      lastKey: key,
    };

    this.notifyTyping();
  }

  private calcIrritation(continuousMs: number): number {
    if (continuousMs < IRRITATION_START_MS) return 0;
    const t = (continuousMs - IRRITATION_START_MS) / (IRRITATION_MAX_MS - IRRITATION_START_MS);
    return Math.min(1, Math.max(0, t));
  }

  private resetTyping(): void {
    this.typing = {
      isTyping: false,
      wpm: 0,
      keysPerSecond: 0,
      irritationLevel: 0,
      continuousMs: 0,
      lastKey: '',
    };
    this.keyPressCount = 0;
    this.recentKeyTimes = [];
    this.notifyTyping();
  }

  onCursorMove(listener: (cursor: CursorPosition) => void): () => void {
    this.cursorListeners.push(listener);
    return () => {
      this.cursorListeners = this.cursorListeners.filter((l) => l !== listener);
    };
  }

  onTyping(listener: (state: TypingState) => void): () => void {
    this.typingListeners.push(listener);
    return () => {
      this.typingListeners = this.typingListeners.filter((l) => l !== listener);
    };
  }

  private notifyTyping(): void {
    const snapshot = this.getTypingState();
    for (const listener of this.typingListeners) {
      listener(snapshot);
    }
  }

  registerClick(): void {
    const now = Date.now();
    const tracker = this.clickTracker;

    if (now - tracker.lastClickTime < 300) {
      this.clickListeners.forEach((l) => l('double'));
    }

    tracker.timestamps.push(now);
    tracker.timestamps = tracker.timestamps.filter((t) => now - t < 1000);

    if (tracker.timestamps.length >= 5) {
      this.clickListeners.forEach((l) => l('rapid'));
      tracker.timestamps = [];
    } else {
      this.clickListeners.forEach((l) => l('single'));
    }

    tracker.lastClickTime = now;
  }

  onClick(listener: (type: 'single' | 'double' | 'rapid') => void): () => void {
    this.clickListeners.push(listener);
    return () => {
      this.clickListeners = this.clickListeners.filter((l) => l !== listener);
    };
  }
}
