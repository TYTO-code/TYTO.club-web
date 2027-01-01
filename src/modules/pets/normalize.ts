import { PET_CELL, PET_MAX_BYTES, contentBounds, detectBackground, fitInCell, keyBackground, unionBounds, type Bounds, type PetGrid } from './sheet';

/*
 * Transforma a imagem que a IA do membro gerou (grade de quadros sobre fundo liso) na folha que a API
 * guarda: tira o fundo, usa o MESMO recorte em todos os quadros, encaixa cada um numa célula 192 × 208
 * e exporta WebP/PNG abaixo do limite. Só navegador (canvas); a matemática está em sheet.ts.
 */

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler a imagem.'));
    };
    img.src = url;
  });
}

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
};

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

export interface NormalizedPet {
  blob: Blob;
  /** Folha já normalizada (`cols` células de largura), para a prévia do loop. */
  url: string;
  cellWidth: number;
  cellHeight: number;
  grid: PetGrid;
}

/** `tolerance` 0–120: quanto a cor pode se afastar do fundo e ainda ser removida. Lança se passar do limite de bytes. */
export async function normalizePetSheet(file: Blob, grid: PetGrid, tolerance: number): Promise<NormalizedPet> {
  const img = await loadImage(file);
  const { cols, rows, frames } = grid;
  const source = canvasOf(img.naturalWidth, img.naturalHeight);
  const sctx = source.getContext('2d', { willReadFrequently: true });
  if (!sctx) throw new Error('Canvas indisponível.');
  sctx.drawImage(img, 0, 0);
  const pixels = sctx.getImageData(0, 0, source.width, source.height);
  keyBackground(pixels.data, detectBackground(pixels.data, source.width, source.height), tolerance);
  sctx.putImageData(pixels, 0, 0);

  const cw = Math.floor(source.width / cols);
  const ch = Math.floor(source.height / rows);
  const regions: Bounds[] = Array.from({ length: frames }, (_, i) => {
    const x0 = (i % cols) * cw;
    const y0 = Math.floor(i / cols) * ch;
    return { x0, y0, x1: x0 + cw, y1: y0 + ch };
  });
  const box = unionBounds(regions.map((r) => contentBounds(pixels.data, source.width, r)));
  if (!box) throw new Error('Não encontrei o personagem na imagem. Ajuste a remoção do fundo.');

  // recorte relativo à célula da origem: a união em coordenadas locais de cada quadro
  const local = unionBounds(
    regions.map((r) => {
      const b = contentBounds(pixels.data, source.width, r);
      return b ? { x0: b.x0 - r.x0, y0: b.y0 - r.y0, x1: b.x1 - r.x0, y1: b.y1 - r.y0 } : null;
    }),
  ) as Bounds;
  const fit = fitInCell({ width: local.x1 - local.x0, height: local.y1 - local.y0 });

  const build = async (scale: number): Promise<Blob | null> => {
    const cellW = Math.max(1, Math.round(PET_CELL.width * scale));
    const cellH = Math.max(1, Math.round(PET_CELL.height * scale));
    const sheet = canvasOf(cellW * cols, cellH * rows);
    const ctx = sheet.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    regions.forEach((r, i) => {
      ctx.drawImage(
        source,
        r.x0 + local.x0, r.y0 + local.y0, local.x1 - local.x0, local.y1 - local.y0,
        (i % cols) * cellW + Math.round(fit.x * scale), Math.floor(i / cols) * cellH + Math.round(fit.y * scale),
        Math.max(1, Math.round(fit.width * scale)), Math.max(1, Math.round(fit.height * scale)),
      );
    });
    return (await toBlob(sheet, 'image/webp', 0.9)) ?? (await toBlob(sheet, 'image/png'));
  };

  for (const scale of [1, 0.75, 0.5, 0.35]) {
    const blob = await build(scale);
    if (blob && blob.size <= PET_MAX_BYTES) {
      return {
        blob,
        url: URL.createObjectURL(blob),
        cellWidth: Math.round(PET_CELL.width * scale),
        cellHeight: Math.round(PET_CELL.height * scale),
        grid,
      };
    }
  }
  throw new Error('too-big');
}
