/**
 * BehaviorStateMachine - Cursor following, random behaviors, edge navigation.
 */
import { PetState, CursorPosition, PomodoroPhase, TypingState } from '../utils/types';

export interface BehaviorConfig {
  followCursor: boolean;
  randomActions: boolean;
  sleepMode: boolean;
}

export interface BehaviorContext {
  cursor: CursorPosition;
  typing: TypingState;
  isIdle: boolean;
  pomodoroPhase: PomodoroPhase;
  isDragging: boolean;
  petX: number;
  petY: number;
  monitorWidth: number;
  monitorHeight: number;
  petSize: number;
}

const RANDOM_BEHAVIORS: PetState[] = [
  'stretching', 'yawning', 'cleaning', 'chasing_tail',
  'sleeping', 'rolling', 'jumping', 'happy', 'scratching',
];

const CURSOR_FOLLOW_RADIUS = 500;
const CURSOR_LOOK_RADIUS = 200;
const CURSOR_STILL_SIT_MS = 2500;
const CURSOR_STILL_SLEEP_MS = 12000;
const WALK_SPEED = 120;
const RUN_SPEED = 260;
const RUN_VELOCITY_THRESHOLD = 500;
const ARRIVE_DIST = 30;

export class BehaviorStateMachine {
  private state: PetState = 'idle';
  private config: BehaviorConfig;
  private randomTimer: ReturnType<typeof setTimeout> | null = null;
  private randomBehaviorEnd: ReturnType<typeof setTimeout> | null = null;
  private isInRandomBehavior = false;
  private forcedState: PetState | null = null;
  private forcedStateTimer: ReturnType<typeof setTimeout> | null = null;
  private facingRight = true;
  private cursorStillSince = Date.now();
  private lastCursorPos = { x: -1, y: -1 };

  constructor(config: BehaviorConfig) {
    this.config = config;
    this.scheduleRandomBehavior();
  }

  updateConfig(config: Partial<BehaviorConfig>): void {
    this.config = { ...this.config, ...config };
    if (!this.config.randomActions) this.clearRandomBehavior();
    else this.scheduleRandomBehavior();
  }

  getState(): PetState {
    return this.forcedState || this.state;
  }

  isFacingRight(): boolean {
    return this.facingRight;
  }

  forceState(state: PetState, durationMs = 2000): void {
    this.forcedState = state;
    if (this.forcedStateTimer) clearTimeout(this.forcedStateTimer);
    this.forcedStateTimer = setTimeout(() => {
      this.forcedState = null;
      this.forcedStateTimer = null;
    }, durationMs);
  }

  update(ctx: BehaviorContext, dt: number): { x: number; y: number; state: PetState } {
    if (this.forcedState) {
      return { x: ctx.petX, y: ctx.petY, state: this.forcedState };
    }

    if (ctx.isDragging) {
      this.state = 'dragging';
      return { x: ctx.petX, y: ctx.petY, state: 'dragging' };
    }

    if (this.isInRandomBehavior) {
      return { x: ctx.petX, y: ctx.petY, state: this.state };
    }

    if (ctx.pomodoroPhase === 'work') {
      this.state = 'sitting';
      return { x: ctx.petX, y: ctx.petY, state: 'sitting' };
    }
    if (ctx.pomodoroPhase === 'break') {
      this.state = 'dancing';
      return { x: ctx.petX, y: ctx.petY, state: 'dancing' };
    }

    if (ctx.typing.isTyping) {
      this.facingRight = false;
      this.state = ctx.typing.irritationLevel >= 0.35 ? 'typing_irritated' : 'typing';
      return { x: ctx.petX, y: ctx.petY, state: this.state };
    }

    if (ctx.isIdle && this.config.sleepMode) {
      this.state = 'sleeping';
      return { x: ctx.petX, y: ctx.petY, state: 'sleeping' };
    }

    if (!this.config.followCursor) {
      this.state = 'idle';
      return { x: ctx.petX, y: ctx.petY, state: 'idle' };
    }

    const cursorMoved =
      Math.abs(ctx.cursor.x - this.lastCursorPos.x) > 3 ||
      Math.abs(ctx.cursor.y - this.lastCursorPos.y) > 3;
    if (cursorMoved || this.lastCursorPos.x < 0) {
      this.cursorStillSince = Date.now();
      this.lastCursorPos = { x: ctx.cursor.x, y: ctx.cursor.y };
    }

    const stillTime = Date.now() - this.cursorStillSince;
    const petCenterX = ctx.petX + ctx.petSize / 2;
    const petCenterY = ctx.petY + ctx.petSize / 2;
    const distToCursor = Math.hypot(ctx.cursor.x - petCenterX, ctx.cursor.y - petCenterY);

    if (stillTime > CURSOR_STILL_SLEEP_MS && this.config.sleepMode && distToCursor < CURSOR_LOOK_RADIUS) {
      this.state = 'sleeping';
      return { x: ctx.petX, y: ctx.petY, state: 'sleeping' };
    }

    if (stillTime > CURSOR_STILL_SIT_MS && distToCursor < CURSOR_LOOK_RADIUS) {
      this.state = 'sitting';
      return { x: ctx.petX, y: ctx.petY, state: 'sitting' };
    }

    if (distToCursor < CURSOR_LOOK_RADIUS && distToCursor > ARRIVE_DIST) {
      const speed = ctx.cursor.velocity > RUN_VELOCITY_THRESHOLD ? RUN_SPEED : WALK_SPEED;
      this.state = speed >= RUN_SPEED ? 'running' : 'walking';
      return this.moveToward(ctx, ctx.cursor.x - ctx.petSize / 2, ctx.cursor.y - ctx.petSize / 2, speed, dt);
    }

    if (distToCursor <= ARRIVE_DIST + 20) {
      if (stillTime < CURSOR_STILL_SIT_MS) {
        this.state = this.getLookDirection(ctx.cursor.x - petCenterX, ctx.cursor.y - petCenterY);
      } else {
        this.state = 'idle';
      }
      return { x: ctx.petX, y: ctx.petY, state: this.state };
    }

    if (distToCursor < CURSOR_FOLLOW_RADIUS) {
      const speed = ctx.cursor.velocity > RUN_VELOCITY_THRESHOLD ? RUN_SPEED : WALK_SPEED;
      this.state = speed >= RUN_SPEED ? 'running' : 'walking';
      return this.moveToward(ctx, ctx.cursor.x - ctx.petSize / 2, ctx.cursor.y - ctx.petSize / 2, speed, dt);
    }

    this.state = 'idle';
    return { x: ctx.petX, y: ctx.petY, state: 'idle' };
  }

  private moveToward(
    ctx: BehaviorContext,
    targetX: number,
    targetY: number,
    speed: number,
    dt: number
  ): { x: number; y: number; state: PetState } {
    const dx = targetX - ctx.petX;
    const dy = targetY - ctx.petY;
    const len = Math.hypot(dx, dy);
    if (len < 1) return { x: ctx.petX, y: ctx.petY, state: this.state };

    this.facingRight = dx > 0;
    const step = speed * dt;
    const moveX = (dx / len) * Math.min(step, len);
    const moveY = (dy / len) * Math.min(step, len);

    return {
      x: this.clampX(ctx.petX + moveX, ctx),
      y: this.clampY(ctx.petY + moveY, ctx),
      state: this.state,
    };
  }

  reactToClick(type: 'single' | 'double' | 'rapid'): void {
    switch (type) {
      case 'single': this.forceState('surprised', 1500); break;
      case 'double': this.forceState('happy', 3000); break;
      case 'rapid': this.forceState('dizzy', 4000); break;
    }
  }

  reactToAi(state: 'thinking' | 'success' | 'error' | 'idle'): void {
    switch (state) {
      case 'thinking': this.forceState('thinking', 60000); break;
      case 'success': this.forceState('success', 2500); break;
      case 'error': this.forceState('error', 2500); break;
      case 'idle': this.forcedState = null; break;
    }
  }

  goToCenter(ctx: BehaviorContext): { x: number; y: number } {
    this.state = 'walking';
    this.facingRight = true;
    return {
      x: ctx.monitorWidth / 2 - ctx.petSize / 2,
      y: ctx.monitorHeight / 2 - ctx.petSize / 2,
    };
  }

  destroy(): void {
    this.clearRandomBehavior();
    if (this.forcedStateTimer) clearTimeout(this.forcedStateTimer);
  }

  private getLookDirection(dx: number, dy: number): PetState {
    if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      return dx > 0 ? 'looking_right' : 'looking_left';
    }
    return dy > 0 ? 'looking_down' : 'looking_up';
  }

  private clampX(x: number, ctx: BehaviorContext): number {
    return Math.max(0, Math.min(ctx.monitorWidth - ctx.petSize, x));
  }

  private clampY(y: number, ctx: BehaviorContext): number {
    const floorY = ctx.monitorHeight - ctx.petSize - 8;
    const yClamped = Math.max(0, Math.min(floorY, y));
    return yClamped;
  }

  private scheduleRandomBehavior(): void {
    if (!this.config.randomActions) return;
    const delay = (90 + Math.random() * 120) * 1000;
    this.randomTimer = setTimeout(() => {
      this.triggerRandomBehavior();
      this.scheduleRandomBehavior();
    }, delay);
  }

  private triggerRandomBehavior(): void {
    if (this.isInRandomBehavior || this.forcedState) return;
    this.isInRandomBehavior = true;
    this.state = RANDOM_BEHAVIORS[Math.floor(Math.random() * RANDOM_BEHAVIORS.length)];
    this.randomBehaviorEnd = setTimeout(() => {
      this.isInRandomBehavior = false;
      this.state = 'idle';
    }, 2500 + Math.random() * 2500);
  }

  private clearRandomBehavior(): void {
    if (this.randomTimer) clearTimeout(this.randomTimer);
    if (this.randomBehaviorEnd) clearTimeout(this.randomBehaviorEnd);
    this.isInRandomBehavior = false;
  }
}
