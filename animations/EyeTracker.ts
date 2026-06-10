/**
 * EyeTracker - Smooth, responsive pupil movement toward cursor.
 * Eyes rotate independently within their sockets; head stays still.
 */
import { EYE_SOCKETS } from './CatPixelArt';

export class EyeTracker {
  private currentLeft = { x: 0, y: 0 };
  private currentRight = { x: 0, y: 0 };
  private targetLeft = { x: 0, y: 0 };
  private targetRight = { x: 0, y: 0 };

  update(
    petX: number,
    petY: number,
    petDisplaySize: number,
    cursorX: number,
    cursorY: number,
    facingRight: boolean
  ): { left: { x: number; y: number }; right: { x: number; y: number } } {
    const ratio = petDisplaySize / 48;
    const headY = petY + 12 * ratio;

    const leftSocketScreen = {
      x: petX + (facingRight ? EYE_SOCKETS.left.x : 48 - EYE_SOCKETS.left.x) * ratio,
      y: headY,
    };
    const rightSocketScreen = {
      x: petX + (facingRight ? EYE_SOCKETS.right.x : 48 - EYE_SOCKETS.right.x) * ratio,
      y: headY,
    };

    this.targetLeft = this.calcPupilOffset(leftSocketScreen.x, leftSocketScreen.y, cursorX, cursorY);
    this.targetRight = this.calcPupilOffset(rightSocketScreen.x, rightSocketScreen.y, cursorX, cursorY);

    const smooth = 0.28;
    this.currentLeft = this.lerp(this.currentLeft, this.targetLeft, smooth);
    this.currentRight = this.lerp(this.currentRight, this.targetRight, smooth);

    return { left: { ...this.currentLeft }, right: { ...this.currentRight } };
  }

  private calcPupilOffset(eyeX: number, eyeY: number, cursorX: number, cursorY: number) {
    const dx = cursorX - eyeX;
    const dy = cursorY - eyeY;
    const dist = Math.hypot(dx, dy);
    const max = EYE_SOCKETS.maxPupilOffset;

    if (dist < 1) return { x: 0, y: 0 };

    const scale = Math.min(max, dist * 0.04);
    return {
      x: (dx / dist) * scale,
      y: (dy / dist) * scale,
    };
  }

  private lerp(
    current: { x: number; y: number },
    target: { x: number; y: number },
    t: number
  ): { x: number; y: number } {
    return {
      x: current.x + (target.x - current.x) * t,
      y: current.y + (target.y - current.y) * t,
    };
  }
}
