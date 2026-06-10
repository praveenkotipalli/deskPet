/**
 * TypingEffects - Flying key particles, sweat drops, and irritation visuals.
 */

export interface KeyParticle {
  char: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  rotation: number;
  vr: number;
  size: number;
}

export class KeyParticleSystem {
  private particles: KeyParticle[] = [];
  private readonly maxParticles = 40;

  spawn(char: string, fromX: number, fromY: number, toX: number, toY: number): void {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 180 + Math.random() * 120;

    this.particles.push({
      char,
      x: fromX + (Math.random() - 0.5) * 20,
      y: fromY + (Math.random() - 0.5) * 20,
      vx: (dx / dist) * speed + (Math.random() - 0.5) * 40,
      vy: (dy / dist) * speed - 60 - Math.random() * 40,
      life: 1,
      maxLife: 0.8 + Math.random() * 0.4,
      rotation: (Math.random() - 0.5) * 0.8,
      vr: (Math.random() - 0.5) * 4,
      size: 14 + Math.random() * 6,
    });

    if (this.particles.length > this.maxParticles) {
      this.particles.splice(0, this.particles.length - this.maxParticles);
    }
  }

  update(dt: number): void {
    const gravity = 320;
    for (const p of this.particles) {
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;
      p.life -= dt / p.maxLife;
      p.vx *= 0.98;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.min(1, p.life);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;

      const w = p.size * 1.4;
      const h = p.size;

      ctx.fillStyle = '#F0F0F0';
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 1;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 3);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      }

      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = '#333';
      ctx.font = `bold ${p.size * 0.65}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.char, 0, 1);

      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  clear(): void {
    this.particles = [];
  }
}

export function drawSweatDrops(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  irritation: number,
  time: number
): void {
  if (irritation < 0.2) return;

  const ratio = size / 48;
  const dropCount = Math.ceil(irritation * 4);
  const positions = [
    { ox: 6, oy: 2 },
    { ox: size - 10, oy: 4 },
    { ox: 2, oy: 14 },
    { ox: size - 6, oy: 16 },
  ];

  for (let i = 0; i < dropCount && i < positions.length; i++) {
    const pos = positions[i];
    const bob = Math.sin(time * 6 + i * 1.5) * 2 * ratio;
    const dropX = x + pos.ox * ratio;
    const dropY = y + pos.oy * ratio + bob;

    ctx.save();
    ctx.globalAlpha = 0.5 + irritation * 0.5;
    ctx.fillStyle = '#6EC6FF';
    ctx.strokeStyle = '#3A9FD8';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(dropX, dropY);
    ctx.bezierCurveTo(dropX - 3 * ratio, dropY + 4 * ratio, dropX - 2 * ratio, dropY + 8 * ratio, dropX, dropY + 9 * ratio);
    ctx.bezierCurveTo(dropX + 2 * ratio, dropY + 8 * ratio, dropX + 3 * ratio, dropY + 4 * ratio, dropX, dropY);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawIrritationTint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  irritation: number
): void {
  if (irritation <= 0.05) return;
  ctx.save();
  ctx.globalAlpha = irritation * 0.55;
  ctx.fillStyle = '#FF3333';
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillRect(x, y, size, size);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
