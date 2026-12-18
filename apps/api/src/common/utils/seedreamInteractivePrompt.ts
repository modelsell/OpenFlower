export interface SeedreamPixelPoint {
  x: number;
  y: number;
}

export interface SeedreamPixelArea extends SeedreamPixelPoint {
  w: number;
  h: number;
}

const INTERACTIVE_MODELS = new Set([
  'dola-seedream-5-0-flash-260915',
  'dola-seedream-5-0-pro-260628',
]);

export function supportsSeedreamInteractivePrompt(modelName: string): boolean {
  return INTERACTIVE_MODELS.has(String(modelName || '').trim().toLowerCase());
}

function normalizeCoordinate(value: number, extent: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(extent) || extent <= 0) {
    throw new RangeError('Seedream coordinates require finite pixels and positive image dimensions');
  }
  return Math.max(0, Math.min(1000, Math.round((value / extent) * 1000)));
}

/** Seedream point and bbox tags use integer coordinates on a 0–1000 image plane. */
export function normalizeSeedreamPoint(
  point: SeedreamPixelPoint,
  imageWidth: number,
  imageHeight: number,
): [number, number] {
  return [normalizeCoordinate(point.x, imageWidth), normalizeCoordinate(point.y, imageHeight)];
}

export function normalizeSeedreamBoundingBox(
  area: SeedreamPixelArea,
  imageWidth: number,
  imageHeight: number,
): [number, number, number, number] {
  const [startX, startY] = normalizeSeedreamPoint(area, imageWidth, imageHeight);
  const [endX, endY] = normalizeSeedreamPoint({ x: area.x + area.w, y: area.y + area.h }, imageWidth, imageHeight);
  return [Math.min(startX, endX), Math.min(startY, endY), Math.max(startX, endX), Math.max(startY, endY)];
}

export function buildSeedreamInteractivePrompt(
  instruction: string,
  area: SeedreamPixelArea,
  imageWidth: number,
  imageHeight: number,
): string {
  const bbox = normalizeSeedreamBoundingBox(area, imageWidth, imageHeight).join(' ');
  return `[EDITING TASK]
Edit the region in Image 1 <bbox>${bbox}</bbox> according to this instruction:
${instruction.trim()}

[STRICT REQUIREMENTS]
The bbox identifies the selected region using coordinates normalized to 0–1000 on Image 1.
Only edit the selected region. Preserve the composition, colors, and details outside it, and blend the edited region seamlessly with its surroundings.
The red rectangle on Image 1 is a selection annotation, not image content. Completely remove the red rectangle and any other selection marks from the output.

[中文指令]
编辑图 1 中 <bbox>${bbox}</bbox> 标记的选区：${instruction.trim()}
坐标以图 1 的实际宽高归一化为 0–1000。仅修改选区内容，保持框外内容不变，并在输出中完全消除红框标记。`;
}
