export interface BackgroundRemovalResult { removedPixels: number; totalPixels: number; }
export type RgbColor = readonly [number, number, number];

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
}

/** Removes a connected color-key background and softens antialiased edges in-place. */
export function removeConnectedColorBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  color: RgbColor,
  tolerance: number,
  softness = 0,
): BackgroundRemovalResult {
  validateImage(rgba, width, height);
  const threshold = Math.max(0, Math.min(255, Number.isFinite(tolerance) ? tolerance : 0));
  const feather = Math.max(0, Math.min(100, Number.isFinite(softness) ? softness : 0));
  const outerThreshold = threshold + feather;
  const totalPixels = width * height;
  const queue = new Uint32Array(totalPixels);
  const visited = new Uint8Array(totalPixels);
  let head = 0;
  let tail = 0;
  let removedPixels = 0;

  const addIfBackground = (index: number) => {
    if (visited[index]) return;
    visited[index] = 1;
    const offset = index * 4;
    if (rgba[offset + 3] === 0) return;
    const dr = rgba[offset] - color[0];
    const dg = rgba[offset + 1] - color[1];
    const db = rgba[offset + 2] - color[2];
    const distance = Math.sqrt(dr * dr + dg * dg + db * db);
    if (distance > outerThreshold) return;

    const originalAlpha = rgba[offset + 3];
    if (distance <= threshold || feather === 0) {
      rgba[offset + 3] = 0;
      removedPixels++;
    } else {
      const foregroundCoverage = Math.min(1, Math.max(0, (distance - threshold) / feather));
      rgba[offset + 3] = Math.round(originalAlpha * foregroundCoverage);
    }
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x++) {
    addIfBackground(x);
    if (height > 1) addIfBackground((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    addIfBackground(y * width);
    if (width > 1) addIfBackground(y * width + width - 1);
  }
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    if (x > 0) addIfBackground(index - 1);
    if (x + 1 < width) addIfBackground(index + 1);
    if (index >= width) addIfBackground(index - width);
    if (index + width < totalPixels) addIfBackground(index + width);
  }
  return { removedPixels, totalPixels };
}

/** Removes only pixels close to the sampled edge color and connected to the image border. */
export function removeBorderConnectedBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance: number,
  softness = 0,
): BackgroundRemovalResult {
  validateImage(rgba, width, height);
  const totalPixels = width * height;
  const corners = [...new Set([0, width - 1, (height - 1) * width, totalPixels - 1])]
    .filter(index => rgba[index * 4 + 3] > 0);
  if (!corners.length) return { removedPixels: 0, totalPixels };
  const background = [0, 1, 2].map(channel => median(corners.map(index => rgba[index * 4 + channel]))) as [number, number, number];
  return removeConnectedColorBackground(rgba, width, height, background, tolerance, softness);
}

function validateImage(rgba: Uint8ClampedArray, width: number, height: number): void {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new Error('Image dimensions are invalid');
  const totalPixels = width * height;
  if (totalPixels > 16_000_000) throw new Error('Image exceeds the 16 megapixel background-removal limit');
  if (rgba.length !== totalPixels * 4) throw new Error('Image pixel data is incomplete');
}
