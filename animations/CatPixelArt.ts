/**
 * CatPixelArt - Cute chibi pixel cat rendered on a 48x48 grid.
 */
import { PetState, CatSkin } from '../utils/types';

export const SPRITE_SIZE = 48;

export const FRAME_COUNT: Record<string, number> = {
  idle: 4, walking: 8, running: 6, sleeping: 2, sitting: 2,
  looking_left: 1, looking_right: 1, looking_up: 1, looking_down: 1,
  jumping: 4, happy: 4, angry: 3, surprised: 2, stretching: 4,
  yawning: 3, cleaning: 4, chasing_tail: 6, rolling: 4, scratching: 3,
  thinking: 2, success: 4, error: 3, dizzy: 4, excited: 4, dancing: 6,
  dragging: 1, falling: 2,
  typing: 4, typing_irritated: 4,
};

const SKINS: Record<CatSkin, { body: string; dark: string; belly: string; stripe: string }> = {
  orange: { body: '#F5A623', dark: '#D4792C', belly: '#FFE8C0', stripe: '#E8873A' },
  gray: { body: '#A8A8B0', dark: '#707078', belly: '#D8D8E0', stripe: '#888890' },
  black: { body: '#3A3A3A', dark: '#1A1A1A', belly: '#555555', stripe: '#2A2A2A' },
  white: { body: '#F5F5F5', dark: '#D0D0D0', belly: '#FFFFFF', stripe: '#E8E8E8' },
  calico: { body: '#F5A623', dark: '#2D2D2D', belly: '#FFE8C0', stripe: '#E8873A' },
};

export const EYE_SOCKETS = {
  left: { x: 20, y: 17 },
  right: { x: 28, y: 17 },
  radius: 2.5,
  maxPupilOffset: 2.2,
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

function drawTypingPose(
  ctx: CanvasRenderingContext2D,
  skin: CatSkin,
  frame: number,
  irritated: boolean
): void {
  const c = SKINS[skin];
  const pawUp = frame % 2 === 0;

  ctx.save();

  // Body leaning forward toward keyboard
  px(ctx, 14, 26, c.body, 20, 14);
  px(ctx, 16, 24, c.body, 16, 4);
  px(ctx, 17, 30, c.belly, 14, 8);

  // Head tilted down-left (watching keyboard)
  px(ctx, 10, 10, c.body, 22, 16);
  px(ctx, 12, 8, c.body, 18, 4);
  px(ctx, 10, 6, c.body, 6, 5);
  px(ctx, 28, 6, c.body, 6, 5);
  px(ctx, 12, 7, c.belly, 3, 3);
  px(ctx, 29, 7, c.belly, 3, 3);

  // Eyes looking down (at keyboard)
  if (irritated) {
    ctx.strokeStyle = '#8B0000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(17, 16); ctx.lineTo(22, 18); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(31, 16); ctx.lineTo(26, 18); ctx.stroke();
    px(ctx, 18, 18, '#FFFFFF', 4, 3);
    px(ctx, 26, 18, '#FFFFFF', 4, 3);
    ctx.fillStyle = '#8B0000';
    px(ctx, 19, 20, '#8B0000', 2, 2);
    px(ctx, 27, 20, '#8B0000', 2, 2);
  } else {
    px(ctx, 18, 17, '#FFFFFF', 4, 4);
    px(ctx, 26, 17, '#FFFFFF', 4, 4);
    ctx.strokeStyle = '#2D2118';
    ctx.strokeRect(18, 17, 4, 4);
    ctx.strokeRect(26, 17, 4, 4);
    ctx.fillStyle = '#2D2118';
    px(ctx, 19, 19, '#2D2118', 2, 2);
    px(ctx, 27, 19, '#2D2118', 2, 2);
  }

  px(ctx, 21, 22, '#FF8FAB', 4, 2);
  if (irritated) {
    ctx.strokeStyle = '#8B0000';
    ctx.beginPath();
    ctx.moveTo(20, 25); ctx.lineTo(22, 27); ctx.lineTo(24, 25);
    ctx.stroke();
  }

  // Alternating paws typing
  const pawY = pawUp ? 32 : 36;
  const pawY2 = pawUp ? 36 : 32;
  px(ctx, 14, pawY, c.dark, 6, 5);
  px(ctx, 22, pawY2, c.dark, 6, 5);
  px(ctx, 14, pawY + 5, '#2D2118', 6, 2);
  px(ctx, 22, pawY2 + 5, '#2D2118', 6, 2);

  // Tail annoyed flick when irritated
  const tailSwing = irritated ? Math.sin(frame * 1.5) * 4 : 2;
  ctx.fillStyle = c.stripe;
  px(ctx, 6 + tailSwing, 28, c.stripe, 3, 3);
  px(ctx, 4 + tailSwing, 24, c.stripe, 2, 3);

  ctx.restore();
}

function drawChibiCat(
  ctx: CanvasRenderingContext2D,
  skin: CatSkin,
  state: PetState,
  frame: number,
  facingRight: boolean
): void {
  if (state === 'typing' || state === 'typing_irritated') {
    drawTypingPose(ctx, skin, frame, state === 'typing_irritated');
    return;
  }

  const c = SKINS[skin];
  const bob = (state === 'walking' || state === 'running' || state === 'idle') && frame % 2 === 1 ? 1 : 0;
  const legPhase = frame % 4;
  const tailSwing = Math.sin(frame * 0.9) * 3;
  const yOff = bob + (state === 'jumping' && frame < 2 ? -4 + frame * 2 : 0);

  ctx.save();
  if (!facingRight) {
    ctx.translate(SPRITE_SIZE, 0);
    ctx.scale(-1, 1);
  }

  // Tail
  const tailX = 8 + tailSwing;
  const tailY = 28 + yOff;
  ctx.fillStyle = c.stripe;
  px(ctx, tailX, tailY, c.stripe, 3, 3);
  px(ctx, tailX - 2, tailY - 3, c.stripe, 3, 3);
  px(ctx, tailX - 1, tailY - 6, c.dark, 2, 3);
  if (state === 'happy' || state === 'excited' || state === 'dancing') {
    px(ctx, tailX + Math.sin(frame) * 2, tailY - 9, c.stripe, 2, 2);
  }

  // Body
  ctx.fillStyle = c.body;
  px(ctx, 14, 24 + yOff, c.body, 20, 14);
  px(ctx, 16, 22 + yOff, c.body, 16, 4);
  px(ctx, 17, 30 + yOff, c.belly, 14, 8);

  // Head
  px(ctx, 12, 8 + yOff, c.body, 24, 18);
  px(ctx, 14, 6 + yOff, c.body, 20, 4);

  // Ears
  px(ctx, 12, 4 + yOff, c.body, 6, 5);
  px(ctx, 30, 4 + yOff, c.body, 6, 5);
  px(ctx, 14, 5 + yOff, c.belly, 3, 3);
  px(ctx, 31, 5 + yOff, c.belly, 3, 3);

  // Cheeks blush
  px(ctx, 13, 22 + yOff, '#FFB8C8', 3, 2);
  px(ctx, 32, 22 + yOff, '#FFB8C8', 3, 2);

  // Eyes - whites only; pupils drawn by SpriteEngine
  const eyeY = 15 + yOff;
  if (state === 'sleeping' || (state === 'idle' && frame === 3)) {
    ctx.fillStyle = '#2D2118';
    px(ctx, 18, eyeY + 2, '#2D2118', 4, 1);
    px(ctx, 26, eyeY + 2, '#2D2118', 4, 1);
  } else if (state === 'happy' || state === 'excited' || state === 'success') {
    ctx.strokeStyle = '#2D2118';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(20, eyeY + 2, 2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(28, eyeY + 2, 2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (state === 'angry') {
    ctx.strokeStyle = '#2D2118';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(17, eyeY); ctx.lineTo(22, eyeY + 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(31, eyeY); ctx.lineTo(26, eyeY + 2); ctx.stroke();
  } else if (state === 'surprised') {
    px(ctx, 17, eyeY - 1, '#FFFFFF', 5, 5);
    px(ctx, 26, eyeY - 1, '#FFFFFF', 5, 5);
    ctx.strokeStyle = '#2D2118';
    ctx.strokeRect(17, eyeY - 1, 5, 5);
    ctx.strokeRect(26, eyeY - 1, 5, 5);
  } else {
    px(ctx, 18, eyeY, '#FFFFFF', 4, 5);
    px(ctx, 26, eyeY, '#FFFFFF', 4, 5);
    ctx.strokeStyle = '#2D2118';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, eyeY, 4, 5);
    ctx.strokeRect(26, eyeY, 4, 5);
  }

  // Nose & mouth
  px(ctx, 22, 21 + yOff, '#FF8FAB', 4, 3);
  ctx.fillStyle = '#2D2118';
  if (state === 'yawning' && frame > 0) {
    px(ctx, 21, 24 + yOff, '#2D2118', 6, 5);
  } else if (state === 'happy' || state === 'excited') {
    ctx.beginPath();
    ctx.arc(24, 27 + yOff, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(24, 24 + yOff);
    ctx.lineTo(22, 26 + yOff);
    ctx.moveTo(24, 24 + yOff);
    ctx.lineTo(26, 26 + yOff);
    ctx.stroke();
  }

  // Whiskers
  ctx.strokeStyle = '#2D2118';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(10, 20 + yOff); ctx.lineTo(16, 21 + yOff);
  ctx.moveTo(10, 23 + yOff); ctx.lineTo(16, 23 + yOff);
  ctx.moveTo(32, 21 + yOff); ctx.lineTo(38, 20 + yOff);
  ctx.moveTo(32, 23 + yOff); ctx.lineTo(38, 23 + yOff);
  ctx.stroke();

  // Legs
  if (state !== 'sleeping' && state !== 'sitting') {
    const legs = state === 'walking' || state === 'running' || state === 'dancing'
      ? [[0, 2], [2, 0], [0, 2], [2, 0]][legPhase]
      : [0, 0];
    px(ctx, 16, 37 + yOff + legs[0], c.dark, 5, 6);
    px(ctx, 27, 37 + yOff + legs[1], c.dark, 5, 6);
    px(ctx, 16, 42 + yOff + legs[0], '#2D2118', 5, 2);
    px(ctx, 27, 42 + yOff + legs[1], '#2D2118', 5, 2);
  }

  if (state === 'sleeping') {
    px(ctx, 10, 30, c.body, 28, 12);
    px(ctx, 12, 28, c.body, 24, 6);
    ctx.fillStyle = '#2D2118';
    px(ctx, 18, 32, '#2D2118', 4, 1);
    px(ctx, 26, 32, '#2D2118', 4, 1);
    ctx.font = '8px sans-serif';
    ctx.fillText('z', 32, 26);
    ctx.fillText('Z', 35, 20);
  }

  if (state === 'sitting') {
    px(ctx, 18, 36 + yOff, c.dark, 12, 8);
  }

  ctx.restore();
}

export function renderPixelFrame(
  ctx: CanvasRenderingContext2D,
  state: PetState,
  frameIndex: number,
  skin: CatSkin,
  facingRight: boolean,
  _drawEyes: boolean
): void {
  ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  drawChibiCat(ctx, skin, state, frameIndex, facingRight);
}
