import { GRID_GAP, type InfographicThemeDef } from '../constants/infographic.constants';

/**
 * Paints the infographic canvas (theme color + square grid) behind a transparent
 * diagram snapshot. The grid is a sibling of the snapshotted element, so
 * html-to-image never sees it and it has to be drawn here.
 */
export async function paintInfographicBackground(snapshot: string, theme: InfographicThemeDef, origin: { x: number; y: number }, pixelRatio: number): Promise<string> {
  const image = new Image();
  image.src = snapshot;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  ctx.fillStyle = theme.canvas;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const gap = GRID_GAP * pixelRatio;
  const offset = (value: number) => (((value * pixelRatio) % gap) + gap) % gap;
  ctx.fillStyle = theme.grid;
  for (let x = offset(origin.x); x < canvas.width; x += gap) ctx.fillRect(Math.round(x), 0, pixelRatio, canvas.height);
  for (let y = offset(origin.y); y < canvas.height; y += gap) ctx.fillRect(0, Math.round(y), canvas.width, pixelRatio);

  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}
