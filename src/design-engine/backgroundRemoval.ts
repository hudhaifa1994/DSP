export interface BackgroundRemovalResult { removedPixels: number; totalPixels: number; }

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
}

/** Removes only pixels close to the sampled edge color and connected to the image border. */
export function removeBorderConnectedBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance: number,
): BackgroundRemovalResult {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new Error('Image dimensions are invalid');
  const totalPixels = width * height;
  if (totalPixels > 16_000_000) throw new Error('Image exceeds the 16 megapixel background-removal limit');
  if (rgba.length !== totalPixels * 4) throw new Error('Image pixel data is incomplete');
  const threshold = Math.max(0, Math.min(255, tolerance));
  const corners = [...new Set([0, width - 1, (height - 1) * width, totalPixels - 1])]
    .filter(index => rgba[index * 4 + 3] > 0);
  if (!corners.length) return { removedPixels: 0, totalPixels };
  const background = [0, 1, 2].map(channel => median(corners.map(index => rgba[index * 4 + channel])));
  const thresholdSquared = threshold * threshold;
  const queue = new Uint32Array(totalPixels);
  let head = 0;
  let tail = 0;
  let removedPixels = 0;
  const addIfBackground = (index: number) => {
    const offset = index * 4;
    if (rgba[offset + 3] === 0) return;
    const dr = rgba[offset] - background[0];
    const dg = rgba[offset + 1] - background[1];
    const db = rgba[offset + 2] - background[2];
    if (dr * dr + dg * dg + db * db > thresholdSquared) return;
    rgba[offset + 3] = 0;
    queue[tail++] = index;
    removedPixels++;
  };
  for (let x = 0; x < width; x++) { addIfBackground(x); if (height > 1) addIfBackground((height - 1) * width + x); }
  for (let y = 1; y < height - 1; y++) { addIfBackground(y * width); if (width > 1) addIfBackground(y * width + width - 1); }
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
