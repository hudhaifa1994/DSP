import * as XLSX from '@e965/xlsx';
import { normalizeSpreadsheetRows } from '../services/spreadsheet';

self.onmessage = (event: MessageEvent<{ buffer: ArrayBuffer; sheetName?: string }>) => {
  try {
    const { buffer, sheetName } = event.data;
    if (buffer.byteLength > 25 * 1024 * 1024) throw new Error('Spreadsheet exceeds the 25 MB limit');
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true, dense: true, sheetRows: 100_001 });
    const name = sheetName || workbook.SheetNames[0];
    if (!name || !workbook.Sheets[name]) throw new Error('The selected worksheet was not found');
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[name], { defval: '', raw: true });
    const normalized = normalizeSpreadsheetRows(records);
    self.postMessage({ type: 'success', sheetNames: workbook.SheetNames, selectedSheet: name, ...normalized });
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
