export interface BackgroundRemovalOutput { dataUrl: string; removedPixels: number; totalPixels: number; }
type WorkerResponse = { type: 'success'; blob: Blob; removedPixels: number; totalPixels: number } | { type: 'error'; message: string };

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not encode transparent image'));
    reader.onerror = () => reject(reader.error || new Error('Could not encode transparent image'));
    reader.readAsDataURL(blob);
  });
}

export async function removeFlatBackground(src: string, tolerance: number, softness = 18, backgroundColor?: string): Promise<BackgroundRemovalOutput> {
  if (typeof Worker === 'undefined') throw new Error('Background removal is not supported in this environment');
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/backgroundRemoval.worker.ts', import.meta.url), { type: 'module' });
    let settled = false;
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      worker.terminate();
      reject(error);
    };
    worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
      if (settled) return;
      if (event.data?.type === 'error') return fail(new Error(event.data.message));
      if (event.data?.type !== 'success' || !(event.data.blob instanceof Blob)) return fail(new Error('Background-removal worker returned an invalid result'));
      settled = true;
      worker.terminate();
      try {
        resolve({ dataUrl: await blobToDataUrl(event.data.blob), removedPixels: event.data.removedPixels, totalPixels: event.data.totalPixels });
      } catch (error) { reject(error); }
    };
    worker.onerror = event => fail(new Error(event.message || 'Background-removal worker failed'));
    worker.postMessage({ src, tolerance, softness, backgroundColor });
  });
}
