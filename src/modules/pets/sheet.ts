/*
 * Lógica pura do pet do membro (testada em sheet.test.ts): a IA do membro devolve uma imagem com os
 * quadros numa grade sobre fundo liso; o site tira o fundo, alinha os quadros e monta a folha que a
 * API guarda. Nada aqui toca o navegador (canvas fica em normalize.ts).
 */

export const PET_CELL = { width: 192, height: 208 } as const;
export const PET_MAX_COLS = 8;
export const PET_MAX_ROWS = 9;
export const PET_MAX_BYTES = 650_000;
export const PET_DEFAULT_FPS = 8;

export interface PetGrid {
  cols: number;
  rows: number;
  frames: number;
}

export const clampInt = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? Math.round(value) : min));

/** Grade segura: colunas e linhas nos limites e quadros entre 1 e cols × rows. */
export function clampGrid(input: { cols: number; rows: number; frames?: number }): PetGrid {
  const cols = clampInt(input.cols, 1, PET_MAX_COLS);
  const rows = clampInt(input.rows, 1, PET_MAX_ROWS);
  return { cols, rows, frames: clampInt(input.frames ?? cols * rows, 1, cols * rows) };
}

/** Posição (em pixels, valores negativos de `background-position`) do quadro `index` na folha. */
export function frameOffset(index: number, cols: number, cellWidth: number, cellHeight: number): { x: number; y: number } {
  const col = index % cols;
  const row = Math.floor(index / cols);
  return { x: -col * cellWidth, y: -row * cellHeight };
}

export const nextFrame = (index: number, frames: number): number => (frames <= 1 ? 0 : (index + 1) % frames);

type Rgb = readonly [number, number, number];

/** Cor de fundo = a mais comum entre os 4 cantos (a IA costuma pintar o fundo liso). */
export function detectBackground(data: Uint8ClampedArray, width: number, height: number): Rgb {
  const at = (x: number, y: number): Rgb => {
    const i = (y * width + x) * 4;
    return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
  };
  const corners = [at(0, 0), at(width - 1, 0), at(0, height - 1), at(width - 1, height - 1)];
  const counts = new Map<string, { c: Rgb; n: number }>();
  for (const c of corners) {
    const key = c.map((v) => v >> 4).join(',');
    const e = counts.get(key);
    if (e) e.n += 1;
    else counts.set(key, { c, n: 1 });
  }
  return [...counts.values()].sort((a, b) => b.n - a.n)[0]?.c ?? [0, 0, 0];
}

/** Zera o alpha dos pixels parecidos com o fundo (com borda suave até `2 × tolerance`). Altera `data`. */
export function keyBackground(data: Uint8ClampedArray, background: Rgb, tolerance: number): void {
  for (let i = 0; i < data.length; i += 4) {
    const dr = (data[i] ?? 0) - background[0];
    const dg = (data[i + 1] ?? 0) - background[1];
    const db = (data[i + 2] ?? 0) - background[2];
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= tolerance) data[i + 3] = 0;
    else if (dist < tolerance * 2) data[i + 3] = Math.round(((data[i + 3] ?? 255) * (dist - tolerance)) / tolerance);
  }
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Caixa que envolve o conteúdo visível (alpha > 0) de uma região; `null` se estiver vazia. */
export function contentBounds(data: Uint8ClampedArray, width: number, region: Bounds): Bounds | null {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let y = region.y0; y < region.y1; y += 1) {
    for (let x = region.x0; x < region.x1; x += 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

/** União de caixas (todos os quadros usam o mesmo recorte, para o pet não "pular" no loop). */
export function unionBounds(list: Array<Bounds | null>): Bounds | null {
  const present = list.filter((b): b is Bounds => b !== null);
  if (present.length === 0) return null;
  return {
    x0: Math.min(...present.map((b) => b.x0)),
    y0: Math.min(...present.map((b) => b.y0)),
    x1: Math.max(...present.map((b) => b.x1)),
    y1: Math.max(...present.map((b) => b.y1)),
  };
}

/** Escala e posição para caber `box` dentro da célula (com margem), centralizado e sem distorcer. */
export function fitInCell(box: { width: number; height: number }, cell = PET_CELL, margin = 4) {
  const scale = Math.min((cell.width - margin * 2) / box.width, (cell.height - margin * 2) / box.height);
  const width = Math.max(1, Math.round(box.width * scale));
  const height = Math.max(1, Math.round(box.height * scale));
  return { scale, width, height, x: Math.round((cell.width - width) / 2), y: cell.height - margin - height };
}
