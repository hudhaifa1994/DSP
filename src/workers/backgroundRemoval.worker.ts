import { removeBorderConnectedBackground } from '../design-engine/backgroundRemoval';

self.onmessage = async (event: MessageEvent<{ src: string; tolerance: number }>) => {
  let bitmap: ImageBitmap | null = null;
  try {
    const { src, tolerance } = event.data;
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
    const result = removeBorderConnectedBackground(imageData.data, bitmap.width, bitmap.height, tolerance);
    context.putImageData(imageData, 0, 0);
    const output = await canvas.convertToBlob({ type: 'image/png' });
    self.postMessage({ type: 'success', blob: output, ...result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  } finally {
    bitmap?.close();
  }
};
