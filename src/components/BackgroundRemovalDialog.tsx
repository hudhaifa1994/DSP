import { useEffect, useRef, useState } from 'react';
import { removeFlatBackground } from '../services/backgroundRemoval';

export default function BackgroundRemovalDialog({ src, onCancel, onApply }: {
  src: string;
  onCancel: () => void;
  onApply: (result: { dataUrl: string; removedPixels: number; totalPixels: number }) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const scaleRef = useRef(1);
  const [mode, setMode] = useState<'sampled' | 'corners'>('sampled');
  const [color, setColor] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(55);
  const [softness, setSoftness] = useState(20);
  const [preview, setPreview] = useState<{ dataUrl: string; removedPixels: number; totalPixels: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d', { willReadFrequently: true });
      if (!canvas || !context) return;
      const scale = Math.min(720 / image.naturalWidth, 460 / image.naturalHeight, 1);
      scaleRef.current = scale;
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixel = context.getImageData(0, 0, 1, 1).data;
      setColor(`#${[pixel[0], pixel[1], pixel[2]].map(value => value.toString(16).padStart(2, '0')).join('')}`);
    };
    image.onerror = () => setError('Image could not be decoded.');
    image.src = src;
    return () => { image.onload = null; image.onerror = null; };
  }, [src]);

  const sample = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height)));
    const pixel = context.getImageData(x, y, 1, 1).data;
    setColor(`#${[pixel[0], pixel[1], pixel[2]].map(value => value.toString(16).padStart(2, '0')).join('')}`);
    setMode('sampled');
    setPreview(null);
    setError('');
  };

  const runPreview = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setPreview(await removeFlatBackground(src, tolerance, softness, mode === 'sampled' ? color : undefined));
    } catch (cause) {
      setError(`Removal failed: ${String(cause)}`);
    } finally {
      setBusy(false);
    }
  };

  return <div className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-4">
    <section role="dialog" aria-modal="true" aria-labelledby="bg-removal-title" className="bg-white dark:bg-neutral-900 rounded-xl p-5 w-full max-w-5xl max-h-[95vh] overflow-auto shadow-2xl">
      <h2 id="bg-removal-title" className="font-bold text-lg">Professional background cleanup</h2>
      <p className="text-xs text-neutral-500 mt-1 mb-3">Click a backdrop pixel to sample its color. Removal is limited to connected areas around image edges, with adjustable edge feathering. It is not AI subject segmentation.</p>
      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold text-sm mb-1">1. Sample the backdrop</h3>
          <div className="bg-neutral-200 dark:bg-neutral-800 p-2 rounded flex justify-center"><canvas ref={canvasRef} onPointerDown={sample} className="max-w-full max-h-[55vh] touch-none cursor-crosshair" title="Click the background color to sample" /></div>
          <p className="text-xs mt-1">Selected color: <span className="inline-block w-4 h-4 align-middle border rounded" style={{ backgroundColor: color }} /> <code>{color}</code></p>
        </div>
        <div>
          <h3 className="font-semibold text-sm mb-2">2. Tune and preview</h3>
          <label className="flex items-center gap-2 mb-3 text-sm"><input type="radio" checked={mode === 'sampled'} onChange={() => { setMode('sampled'); setPreview(null); }} /> Use sampled color</label>
          <label className="flex items-center gap-2 mb-3 text-sm"><input type="radio" checked={mode === 'corners'} onChange={() => { setMode('corners'); setPreview(null); }} /> Auto-detect from corners</label>
          <label className="block mb-3 text-sm"><span className="flex justify-between"><span>Color tolerance</span><span>{tolerance}</span></span><input aria-label="Color tolerance" className="w-full" type="range" min="0" max="255" value={tolerance} onChange={event => { setTolerance(Number(event.target.value)); setPreview(null); }} /></label>
          <label className="block mb-3 text-sm"><span className="flex justify-between"><span>Edge softness</span><span>{softness}</span></span><input aria-label="Edge softness" className="w-full" type="range" min="0" max="80" value={softness} onChange={event => { setSoftness(Number(event.target.value)); setPreview(null); }} /></label>
          <button className="btn-primary mb-3" disabled={busy} onClick={() => void runPreview()}>{busy ? 'Processing in background…' : 'Generate preview'}</button>
          {preview && <div><h3 className="font-semibold text-sm mb-1">3. Preview on transparency</h3><div className="rounded border p-2 bg-[linear-gradient(45deg,#ccc_25%,transparent_25%),linear-gradient(-45deg,#ccc_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ccc_75%),linear-gradient(-45deg,transparent_75%,#ccc_75%)] bg-[size:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] flex justify-center"><img src={preview.dataUrl} alt="Background removal preview" className="max-h-56 max-w-full object-contain" /></div><p className="text-xs mt-1">{preview.totalPixels ? Math.round(preview.removedPixels / preview.totalPixels * 100) : 0}% of pixels fully removed. Review edges before applying.</p></div>}
          {error && <p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-4"><button className="btn" onClick={onCancel}>Cancel</button><button className="btn-primary" disabled={!preview || busy} onClick={() => preview && onApply(preview)}>Apply removal</button></div>
    </section>
  </div>;
}
