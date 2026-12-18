import {
  buildSeedreamInteractivePrompt,
  normalizeSeedreamBoundingBox,
  normalizeSeedreamPoint,
  supportsSeedreamInteractivePrompt,
} from './seedreamInteractivePrompt';

describe('Seedream interactive coordinates', () => {
  it('normalizes against each actual image dimension and rounds to integers', () => {
    expect(normalizeSeedreamPoint({ x: 333, y: 125 }, 2000, 1000)).toEqual([167, 125]);
    expect(normalizeSeedreamBoundingBox({ x: 200, y: 100, w: 800, h: 500 }, 2000, 1000))
      .toEqual([100, 100, 500, 600]);
  });

  it('clamps coordinates to the full 0–1000 plane and orders reversed corners', () => {
    expect(normalizeSeedreamBoundingBox({ x: 1100, y: 600, w: -1200, h: -700 }, 1000, 500))
      .toEqual([0, 0, 1000, 1000]);
    expect(normalizeSeedreamPoint({ x: -10, y: 700 }, 1000, 500)).toEqual([0, 1000]);
  });

  it.each([
    [{ x: Number.NaN, y: 1 }, 100, 100],
    [{ x: 1, y: Number.POSITIVE_INFINITY }, 100, 100],
    [{ x: 1, y: 1 }, 0, 100],
    [{ x: 1, y: 1 }, 100, -1],
  ])('rejects invalid pixels or image dimensions', (point, width, height) => {
    expect(() => normalizeSeedreamPoint(point, width, height)).toThrow(RangeError);
  });

  it('uses native bbox syntax and asks to remove the uploaded annotation', () => {
    const prompt = buildSeedreamInteractivePrompt('  replace with blue sky  ', { x: 100, y: 50, w: 200, h: 100 }, 1000, 500);
    expect(prompt).toContain('Image 1 <bbox>100 100 300 300</bbox>');
    expect(prompt).toContain('replace with blue sky');
    expect(prompt).toContain('Completely remove the red rectangle');
  });

  it('enables native tags only for the two requested Dola models', () => {
    expect(supportsSeedreamInteractivePrompt('dola-seedream-5-0-flash-260915')).toBe(true);
    expect(supportsSeedreamInteractivePrompt('dola-seedream-5-0-pro-260628')).toBe(true);
    expect(supportsSeedreamInteractivePrompt('doubao-seedream-4-5-251128')).toBe(false);
    expect(supportsSeedreamInteractivePrompt('gemini-nano-banana-2.1')).toBe(false);
  });
});
