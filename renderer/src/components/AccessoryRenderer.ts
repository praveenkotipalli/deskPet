/**
 * AccessoryRenderer - Draws optional cat accessories on the canvas overlay.
 */
import { AccessoryState } from '../../../utils/types';

export function drawAccessories(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accessories: AccessoryState
): void {
  const s = scale;

  if (accessories.hat) {
    ctx.fillStyle = '#E74C3C';
    ctx.fillRect(cx - 10 * s, cy - 22 * s, 20 * s, 4 * s);
    ctx.fillRect(cx - 6 * s, cy - 30 * s, 12 * s, 10 * s);
  }

  if (accessories.glasses) {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5 * s;
    for (const ex of [-5, 5]) {
      ctx.beginPath();
      ctx.arc(cx + ex * s, cy - 4 * s, 4 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 1 * s, cy - 4 * s);
    ctx.lineTo(cx + 1 * s, cy - 4 * s);
    ctx.stroke();
  }

  if (accessories.bow) {
    ctx.fillStyle = '#FF69B4';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 6 * s, cy - 16 * s, 4 * s, 3 * s, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FF1493';
    ctx.beginPath();
    ctx.arc(cx, cy - 16 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  if (accessories.cape) {
    ctx.fillStyle = '#9B59B6';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - 12 * s, cy - 4 * s);
    ctx.quadraticCurveTo(cx - 16 * s, cy + 10 * s, cx - 8 * s, cy + 14 * s);
    ctx.lineTo(cx + 8 * s, cy + 14 * s);
    ctx.quadraticCurveTo(cx + 16 * s, cy + 10 * s, cx + 12 * s, cy - 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
