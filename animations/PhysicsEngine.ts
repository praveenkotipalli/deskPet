/**
 * PhysicsEngine - Drag, throw, gravity, bounce, and friction simulation.
 */
import { PhysicsState } from '../utils/types';

export interface PhysicsConfig {
  gravity: number;
  bounceDamping: number;
  friction: number;
  groundY: number;
}

export class PhysicsEngine {
  private state: PhysicsState = {
    vx: 0,
    vy: 0,
    isDragging: false,
    isFalling: false,
  };
  private config: PhysicsConfig;
  private position = { x: 0, y: 0 };
  private dragOffset = { x: 0, y: 0 };
  private lastDragPos = { x: 0, y: 0, time: 0 };

  constructor(config: Partial<PhysicsConfig> = {}) {
    this.config = {
      gravity: 1200,
      bounceDamping: 0.5,
      friction: 0.92,
      groundY: 0,
      ...config,
    };
  }

  setGroundY(y: number): void {
    this.config.groundY = y;
  }

  getState(): PhysicsState {
    return { ...this.state };
  }

  getPosition(): { x: number; y: number } {
    return { ...this.position };
  }

  setPosition(x: number, y: number): void {
    this.position = { x, y };
  }

  startDrag(mouseX: number, mouseY: number): void {
    this.state.isDragging = true;
    this.state.isFalling = false;
    this.state.vx = 0;
    this.state.vy = 0;
    this.dragOffset = {
      x: mouseX - this.position.x,
      y: mouseY - this.position.y,
    };
    this.lastDragPos = { x: mouseX, y: mouseY, time: performance.now() };
  }

  updateDrag(mouseX: number, mouseY: number): void {
    if (!this.state.isDragging) return;

    const now = performance.now();
    const dt = (now - this.lastDragPos.time) / 1000;
    if (dt > 0) {
      this.state.vx = (mouseX - this.lastDragPos.x) / dt;
      this.state.vy = (mouseY - this.lastDragPos.y) / dt;
    }

    this.position = {
      x: mouseX - this.dragOffset.x,
      y: mouseY - this.dragOffset.y,
    };
    this.lastDragPos = { x: mouseX, y: mouseY, time: now };
  }

  endDrag(): void {
    if (!this.state.isDragging) return;
    this.state.isDragging = false;
    this.state.isFalling = true;
    this.state.vx *= 0.8;
    this.state.vy *= 0.8;
  }

  update(dt: number): { x: number; y: number; landed: boolean } {
    if (this.state.isDragging) {
      return { ...this.position, landed: false };
    }

    if (!this.state.isFalling && this.state.vx === 0 && this.state.vy === 0) {
      return { ...this.position, landed: true };
    }

    this.state.vy += this.config.gravity * dt;
    this.position.x += this.state.vx * dt;
    this.position.y += this.state.vy * dt;

    if (this.position.y >= this.config.groundY) {
      this.position.y = this.config.groundY;
      this.state.vy = -this.state.vy * this.config.bounceDamping;
      this.state.vx *= this.config.friction;

      if (Math.abs(this.state.vy) < 30) {
        this.state.vy = 0;
        this.state.isFalling = false;
      }
      if (Math.abs(this.state.vx) < 5) {
        this.state.vx = 0;
      }

      const landed = !this.state.isFalling && this.state.vx === 0 && this.state.vy === 0;
      return { ...this.position, landed };
    }

    return { ...this.position, landed: false };
  }

  isDragging(): boolean {
    return this.state.isDragging;
  }

  isActive(): boolean {
    return this.state.isDragging || this.state.isFalling || this.state.vx !== 0 || this.state.vy !== 0;
  }
}
