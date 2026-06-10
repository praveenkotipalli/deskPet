/**
 * SpriteEngine - 60 FPS canvas sprite animation with positioned rendering.
 */
import { PetState, CatSkin } from '../utils/types';
import {
  renderPixelFrame,
  FRAME_COUNT,
  SPRITE_SIZE,
  EYE_SOCKETS,
} from './CatPixelArt';
import { drawSweatDrops, drawIrritationTint } from './TypingEffects';

export interface SpriteEngineConfig {
  scale: number;
  animationSpeed: number;
  opacity: number;
}

export interface RenderOverlay {
  draw: (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => void;
}

export class SpriteEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  private currentState: PetState = 'idle';
  private currentFrame = 0;
  private frameTimer = 0;
  private facingRight = true;
  private skin: CatSkin = 'orange';
  private config: SpriteEngineConfig = { scale: 2.5, animationSpeed: 1, opacity: 1 };
  private position = { x: 0, y: 0 };
  private irritationLevel = 0;
  private animTime = 0;
  private typingSpeed = 1;
  private lastTimestamp = 0;
  private animationId: number | null = null;
  private onFrame: ((ctx: CanvasRenderingContext2D, dt: number) => void) | null = null;
  private eyePupilOffset = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } };
  private overlay: RenderOverlay | null = null;
  private externalDraw: ((ctx: CanvasRenderingContext2D) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true })!;
    this.ctx.imageSmoothingEnabled = false;
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = SPRITE_SIZE;
    this.offscreen.height = SPRITE_SIZE;
    this.offCtx = this.offscreen.getContext('2d')!;
    this.offCtx.imageSmoothingEnabled = false;
  }

  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  setConfig(config: Partial<SpriteEngineConfig>): void {
    this.config = { ...this.config, ...config };
  }

  setPosition(x: number, y: number): void {
    this.position = { x, y };
  }

  getPosition(): { x: number; y: number } {
    return { ...this.position };
  }

  getDisplaySize(): number {
    return SPRITE_SIZE * this.config.scale;
  }

  getHitBounds(): { x: number; y: number; width: number; height: number } {
    const size = this.getDisplaySize();
    return { x: this.position.x, y: this.position.y, width: size, height: size };
  }

  setIrritationLevel(level: number): void {
    this.irritationLevel = Math.max(0, Math.min(1, level));
  }

  setTypingSpeed(keysPerSecond: number): void {
    this.typingSpeed = Math.max(0.5, Math.min(3, keysPerSecond / 4));
  }

  pulseTypingFrame(): void {
    if (this.currentState === 'typing' || this.currentState === 'typing_irritated') {
      this.currentFrame = (this.currentFrame + 1) % (FRAME_COUNT[this.currentState] || 4);
      this.frameTimer = 0;
    }
  }

  setState(state: PetState): void {
    if (this.currentState !== state) {
      this.currentState = state;
      this.currentFrame = 0;
      this.frameTimer = 0;
    }
  }

  getState(): PetState {
    return this.currentState;
  }

  setFacingRight(right: boolean): void {
    this.facingRight = right;
  }

  isFacingRight(): boolean {
    return this.facingRight;
  }

  setSkin(skin: CatSkin): void {
    this.skin = skin;
  }

  setEyePupilOffset(left: { x: number; y: number }, right: { x: number; y: number }): void {
    this.eyePupilOffset = { left, right };
  }

  setOverlay(overlay: RenderOverlay | null): void {
    this.overlay = overlay;
  }

  setExternalDraw(fn: ((ctx: CanvasRenderingContext2D) => void) | null): void {
    this.externalDraw = fn;
  }

  setOnFrame(callback: (ctx: CanvasRenderingContext2D, dt: number) => void): void {
    this.onFrame = callback;
  }

  start(): void {
    if (this.animationId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (timestamp: number) => {
      const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = timestamp;
      this.animTime += dt;
      this.update(dt);
      this.render();
      this.onFrame?.(this.ctx, dt);
      this.animationId = requestAnimationFrame(loop);
    };
    this.animationId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private update(dt: number): void {
    const frameCount = FRAME_COUNT[this.currentState] || 4;
    let frameDuration = stateFrameSpeed(this.currentState) / this.config.animationSpeed;

    if (this.currentState === 'typing' || this.currentState === 'typing_irritated') {
      frameDuration = 0.12 / this.typingSpeed;
    }

    this.frameTimer += dt;
    while (this.frameTimer >= frameDuration) {
      this.frameTimer -= frameDuration;
      this.currentFrame = (this.currentFrame + 1) % frameCount;
    }
  }

  private render(): void {
    const { scale, opacity } = this.config;
    const size = SPRITE_SIZE * scale;
    const { x, y } = this.position;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.externalDraw?.(this.ctx);
    this.ctx.globalAlpha = opacity;

    renderPixelFrame(this.offCtx, this.currentState, this.currentFrame, this.skin, this.facingRight, true);

    if (!this.facingRight) {
      this.ctx.save();
      this.ctx.translate(x + size, y);
      this.ctx.scale(-1, 1);
      this.ctx.drawImage(this.offscreen, 0, 0, size, size);
      this.ctx.restore();
      this.drawPupilsScreen(x, y, size, false);
    } else {
      this.ctx.drawImage(this.offscreen, x, y, size, size);
      this.drawPupilsScreen(x, y, size, true);
    }

    if (this.irritationLevel > 0) {
      drawIrritationTint(this.ctx, x, y, size, this.irritationLevel);
      drawSweatDrops(this.ctx, x, y, size, this.irritationLevel, this.animTime);
    }

    this.overlay?.draw(this.ctx, x, y, size);
    this.ctx.globalAlpha = 1;
  }

  private drawPupilsScreen(x: number, y: number, size: number, facingRight: boolean): void {
    if (this.currentState === 'typing' || this.currentState === 'typing_irritated') return;

    const ratio = size / SPRITE_SIZE;
    const s = EYE_SOCKETS;
    this.ctx.fillStyle = '#1A1A1A';

    for (const [key, offset] of [
      ['left', this.eyePupilOffset.left],
      ['right', this.eyePupilOffset.right],
    ] as const) {
      const socket = key === 'left' ? s.left : s.right;
      const px = facingRight ? socket.x : SPRITE_SIZE - socket.x;
      this.ctx.beginPath();
      this.ctx.arc(
        x + px * ratio + offset.x * ratio,
        y + socket.y * ratio + offset.y * ratio,
        1.5 * ratio,
        0,
        Math.PI * 2
      );
      this.ctx.fill();
    }
  }

  destroy(): void {
    this.stop();
  }
}

function stateFrameSpeed(state: PetState): number {
  if (state === 'running') return 0.06;
  if (state === 'walking') return 0.1;
  if (state === 'dancing') return 0.08;
  if (state === 'typing' || state === 'typing_irritated') return 0.12;
  return 0.14;
}
