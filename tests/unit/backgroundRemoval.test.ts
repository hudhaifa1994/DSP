import { describe, expect, it } from 'vitest';
import { removeBorderConnectedBackground } from '../../src/design-engine/backgroundRemoval';

function image(width: number, height: number, color: [number, number, number, number]): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index++) pixels.set(color, index * 4);
  return pixels;
}

describe('flat background removal', () => {
  it('removes a uniform edge-connected background but keeps the foreground', () => {
    const width = 5; const height = 5;
    const pixels = image(width, height, [255, 255, 255, 255]);
    pixels.set([20, 70, 180, 255], (2 * width + 2) * 4);
    const result = removeBorderConnectedBackground(pixels, width, height, 0);
    expect(result).toEqual({ removedPixels: 24, totalPixels: 25 });
    expect(pixels[(2 * width + 2) * 4 + 3]).toBe(255);
    expect(pixels[3]).toBe(0);
  });

  it('leaves same-colored pixels inside a closed foreground region untouched', () => {
    const width = 7; const height = 7;
    const pixels = image(width, height, [255, 255, 255, 255]);
    for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) pixels.set([20, 70, 180, 255], (y * width + x) * 4);
    pixels.set([255, 255, 255, 255], (3 * width + 3) * 4);
    const result = removeBorderConnectedBackground(pixels, width, height, 0);
    expect(result.removedPixels).toBe(24);
    expect(pixels[(3 * width + 3) * 4 + 3]).toBe(255);
  });

  it('validates image dimensions and pixel buffer size', () => {
    expect(() => removeBorderConnectedBackground(new Uint8ClampedArray(4), 0, 1, 20)).toThrow('dimensions');
    expect(() => removeBorderConnectedBackground(new Uint8ClampedArray(4), 2, 2, 20)).toThrow('incomplete');
    expect(() => removeBorderConnectedBackground(new Uint8ClampedArray(0), 4001, 4000, 20)).toThrow('16 megapixel');
  });
});
