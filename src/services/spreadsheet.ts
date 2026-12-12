export interface SpreadsheetResult { sheetNames: string[]; selectedSheet: string; rows: Record<string,string>[]; columns: string[]; truncated: boolean; }
export function normalizeSpreadsheetRows(records: Record<string,unknown>[], limit=100_000): {rows:Record<string,string>[];columns:string[];truncated:boolean} {
  const rows=records.slice(0,limit).map(row=>Object.fromEntries(Object.entries(row).map(([key,value])=>[key,value instanceof Date?value.toISOString().slice(0,10):String(value??'').trim()])));
  return {rows,columns:Object.keys(rows[0]||{}),truncated:records.length>limit};
}
export async function parseSpreadsheet(buffer: ArrayBuffer, sheetName?: string): Promise<SpreadsheetResult> {
  if (buffer.byteLength > 25 * 1024 * 1024) throw new Error('Spreadsheet exceeds the 25 MB limit');
  return new Promise((resolve,reject)=>{
    const worker = new Worker(new URL('../workers/spreadsheet.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<any>) => {
      worker.terminate();
      if(event.data?.type==='error') reject(new Error(event.data.message)); else resolve(event.data as SpreadsheetResult);
    };
    worker.onerror = (event) => { worker.terminate(); reject(new Error(event.message || 'Spreadsheet worker failed')); };
    worker.postMessage({buffer,sheetName},[buffer]);
  });
}
