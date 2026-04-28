// Pixel art cat face renderer for canvas
import { CatType, CAT_COLORS, CELL_SIZE } from './gameEngine';

const catCanvasCache = new Map<string, HTMLCanvasElement>();

export function drawCatCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cat: CatType,
  ghost: boolean = false,
  size: number = CELL_SIZE
) {
  const cacheKey = `${cat}-${ghost}-${size}`;
  
  let cached = catCanvasCache.get(cacheKey);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = size;
    cached.height = size;
    const offCtx = cached.getContext('2d')!;
    renderCatToContext(offCtx, cat, ghost, size);
    catCanvasCache.set(cacheKey, cached);
  }
  
  ctx.drawImage(cached, x, y);
}

function renderCatToContext(
  ctx: CanvasRenderingContext2D,
  cat: CatType,
  ghost: boolean,
  size: number
) {
  const colors = CAT_COLORS[cat];
  const p = size / 16; // pixel unit

  ctx.globalAlpha = ghost ? 0.25 : 1;

  // Body (rounded square)
  ctx.fillStyle = colors.body;
  roundRect(ctx, p, p * 2, size - p * 2, size - p * 3, p * 2);
  ctx.fill();

  // Ears (triangles)
  ctx.fillStyle = colors.accent;
  // Left ear
  ctx.beginPath();
  ctx.moveTo(p * 2, p * 3);
  ctx.lineTo(p * 4, p * 0.5);
  ctx.lineTo(p * 6, p * 3);
  ctx.closePath();
  ctx.fill();

  // Right ear
  ctx.beginPath();
  ctx.moveTo(size - p * 6, p * 3);
  ctx.lineTo(size - p * 4, p * 0.5);
  ctx.lineTo(size - p * 2, p * 3);
  ctx.closePath();
  ctx.fill();

  // Inner ears
  ctx.fillStyle = '#FFB6C1';
  ctx.beginPath();
  ctx.moveTo(p * 3, p * 3);
  ctx.lineTo(p * 4, p * 1.5);
  ctx.lineTo(p * 5, p * 3);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size - p * 5, p * 3);
  ctx.lineTo(size - p * 4, p * 1.5);
  ctx.lineTo(size - p * 3, p * 3);
  ctx.closePath();
  ctx.fill();

  // Eyes
  ctx.fillStyle = colors.eyes;
  const eyeSize = p * 2.5;
  const eyeY = p * 6;
  // Left eye
  ctx.beginPath();
  ctx.ellipse(p * 5, eyeY, eyeSize * 0.6, eyeSize * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Right eye
  ctx.beginPath();
  ctx.ellipse(size - p * 5, eyeY, eyeSize * 0.6, eyeSize * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupils
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.ellipse(p * 5.3, eyeY, p * 0.7, p * 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size - p * 4.7, eyeY, p * 0.7, p * 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye shine
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(p * 4.5, eyeY - p * 0.5, p * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size - p * 5.5, eyeY - p * 0.5, p * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.fillStyle = '#FFB6C1';
  ctx.beginPath();
  ctx.moveTo(size / 2, p * 8);
  ctx.lineTo(size / 2 - p, p * 9);
  ctx.lineTo(size / 2 + p, p * 9);
  ctx.closePath();
  ctx.fill();

  // Mouth
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = p * 0.4;
  ctx.beginPath();
  ctx.moveTo(size / 2, p * 9);
  ctx.quadraticCurveTo(size / 2 - p * 1.5, p * 10.5, size / 2 - p * 2.5, p * 9.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size / 2, p * 9);
  ctx.quadraticCurveTo(size / 2 + p * 1.5, p * 10.5, size / 2 + p * 2.5, p * 9.5);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = ghost ? `${colors.accent}66` : colors.accent;
  ctx.lineWidth = p * 0.3;
  // Left whiskers
  ctx.beginPath();
  ctx.moveTo(p * 2, p * 8.5);
  ctx.lineTo(p * 0, p * 7.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p * 2, p * 9.5);
  ctx.lineTo(p * 0, p * 10);
  ctx.stroke();
  // Right whiskers
  ctx.beginPath();
  ctx.moveTo(size - p * 2, p * 8.5);
  ctx.lineTo(size, p * 7.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size - p * 2, p * 9.5);
  ctx.lineTo(size, p * 10);
  ctx.stroke();

  // Border
  ctx.strokeStyle = ghost ? `${colors.accent}44` : colors.accent;
  ctx.lineWidth = p * 0.5;
  roundRect(ctx, p, p * 2, size - p * 2, size - p * 3, p * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
