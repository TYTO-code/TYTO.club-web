export type ParsedCell = string | number | null;

export interface ParsedDataset {
  columns: string[];
  rows: Record<string, ParsedCell>[];
}

/** Parser de CSV simples: trata campos entre aspas (com vírgula/aspas escapadas), suficiente para exports comuns. */
export function parseCsv(text: string, delimiter = ','): ParsedDataset {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [] };

  function parseLine(line: string): string[] {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current);
    return cells;
  }

  const columns = parseLine(lines[0]).map((c) => c.trim());
  const rows = lines.slice(1).map((line) => {
    const cells = parseLine(line);
    const row: Record<string, ParsedCell> = {};
    columns.forEach((col, idx) => {
      const raw = (cells[idx] ?? '').trim();
      if (raw === '') { row[col] = null; return; }
      const asNumber = Number(raw);
      row[col] = raw !== '' && !Number.isNaN(asNumber) ? asNumber : raw;
    });
    return row;
  });

  return { columns, rows };
}

export function parseJsonDataset(text: string): ParsedDataset {
  const data = JSON.parse(text);
  const rows: Record<string, ParsedCell>[] = Array.isArray(data) ? data : [data];
  const columnSet = new Set<string>();
  rows.forEach((row) => Object.keys(row).forEach((key) => columnSet.add(key)));
  return { columns: Array.from(columnSet), rows };
}

export type ColumnType = 'number' | 'string' | 'boolean' | 'empty';

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  missingCount: number;
  uniqueCount: number;
  mean?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  outlierCount?: number;
}

export interface DatasetProfile {
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  columns: ColumnProfile[];
  correlations: { a: string; b: string; r: number }[];
}

function inferColumnType(values: ParsedCell[]): ColumnType {
  const nonNull = values.filter((v) => v !== null && v !== '');
  if (nonNull.length === 0) return 'empty';
  if (nonNull.every((v) => typeof v === 'number')) return 'number';
  if (nonNull.every((v) => v === 'true' || v === 'false')) return 'boolean';
  return 'string';
}

export function detectOutliersIQR(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  return values.filter((v) => v < lower || v > upper);
}

export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  const meanX = x.reduce((s, v) => s + v, 0) / n;
  const meanY = y.reduce((s, v) => s + v, 0) / n;
  let numerator = 0, denomX = 0, denomY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }
  const denom = Math.sqrt(denomX * denomY);
  return denom === 0 ? 0 : numerator / denom;
}

export function profileDataset({ columns, rows }: ParsedDataset): DatasetProfile {
  const columnProfiles: ColumnProfile[] = columns.map((name) => {
    const values = rows.map((row) => row[name]);
    const type = inferColumnType(values);
    const missingCount = values.filter((v) => v === null || v === '').length;
    const uniqueCount = new Set(values.map((v) => String(v))).size;

    if (type === 'number') {
      const numbers = values.filter((v): v is number => typeof v === 'number');
      const mean = numbers.reduce((s, v) => s + v, 0) / (numbers.length || 1);
      const variance = numbers.reduce((s, v) => s + (v - mean) ** 2, 0) / (numbers.length || 1);
      return {
        name, type, missingCount, uniqueCount,
        mean, stdDev: Math.sqrt(variance),
        min: Math.min(...numbers), max: Math.max(...numbers),
        outlierCount: detectOutliersIQR(numbers).length,
      };
    }

    return { name, type, missingCount, uniqueCount };
  });

  const rowSignatures = rows.map((row) => JSON.stringify(columns.map((c) => row[c])));
  const duplicateRowCount = rowSignatures.length - new Set(rowSignatures).size;

  const numericColumns = columnProfiles.filter((c) => c.type === 'number').map((c) => c.name);
  const correlations: DatasetProfile['correlations'] = [];
  for (let i = 0; i < numericColumns.length; i++) {
    for (let j = i + 1; j < numericColumns.length; j++) {
      const a = numericColumns[i];
      const b = numericColumns[j];
      const xs = rows.map((row) => Number(row[a])).filter((v) => !Number.isNaN(v));
      const ys = rows.map((row) => Number(row[b])).filter((v) => !Number.isNaN(v));
      if (xs.length > 1 && ys.length > 1) {
        correlations.push({ a, b, r: pearsonCorrelation(xs, ys) });
      }
    }
  }

  return { rowCount: rows.length, columnCount: columns.length, duplicateRowCount, columns: columnProfiles, correlations };
}

export function linearRegression(x: number[], y: number[]): { slope: number; intercept: number; r2: number } {
  const n = x.length;
  const meanX = x.reduce((s, v) => s + v, 0) / n;
  const meanY = y.reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (x[i] - meanX) * (y[i] - meanY); den += (x[i] - meanX) ** 2; }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  const predicted = x.map((xi) => slope * xi + intercept);
  const ssRes = y.reduce((s, yi, i) => s + (yi - predicted[i]) ** 2, 0);
  const ssTot = y.reduce((s, yi) => s + (yi - meanY) ** 2, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
  return { slope, intercept, r2 };
}

export function movingAverage(values: number[], windowSize: number): number[] {
  return values.map((_, i) => {
    const start = Math.max(0, i - windowSize + 1);
    const window = values.slice(start, i + 1);
    return window.reduce((s, v) => s + v, 0) / window.length;
  });
}
