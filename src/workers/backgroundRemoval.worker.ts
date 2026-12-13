import { removeBorderConnectedBackground, removeConnectedColorBackground } from '../design-engine/backgroundRemoval';

self.onmessage = async (event: MessageEvent<{ src: string; tolerance: number; softness?: number; backgroundColor?: string }>) => {
  let bitmap: ImageBitmap | null = null;
  try {
    const { src, tolerance, softness = 18, backgroundColor } = event.data;
    if (typeof src !== 'string' || !src) throw new Error('No image source was provided');
    const response = await fetch(src);
    if (!response.ok) throw new Error(`Image could not be loaded (${response.status})`);
    bitmap = await createImageBitmap(await response.blob());
    const pixels = bitmap.width * bitmap.height;
    if (pixels > 16_000_000) throw new Error('Image exceeds the 16 megapixel background-removal limit');
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not create an image processing context');
    context.drawImage(bitmap, 0, 0);
    const imageData = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const colorMatch = typeof backgroundColor === 'string' ? /^#([0-9a-f]{6})$/i.exec(backgroundColor) : null;
    const result = colorMatch
      ? removeConnectedColorBackground(imageData.data, bitmap.width, bitmap.height, [
          parseInt(colorMatch[1].slice(0, 2), 16),
          parseInt(colorMatch[1].slice(2, 4), 16),
          parseInt(colorMatch[1].slice(4, 6), 16),
        ], tolerance, softness)
      : removeBorderConnectedBackground(imageData.data, bitmap.width, bitmap.height, tolerance, softness);
    context.putImageData(imageData, 0, 0);
    const output = await canvas.convertToBlob({ type: 'image/png' });
    self.postMessage({ type: 'success', blob: output, ...result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  } finally {
    bitmap?.close();
  }
};
