import { DEVICE_IMAGE_LIMITS, fitWithin } from '../utils/userBackground';

/*
 * Imagem de fundo enviada pelo membro, guardada só neste aparelho (IndexedDB do navegador — cabe
 * bem mais que o localStorage e guarda o arquivo como Blob, sem base64). Nunca vai para o servidor:
 * a conta só sabe que o membro usa "a imagem do aparelho" (`background.kind = 'device'`).
 *
 * Toda imagem é redesenhada num canvas e regravada como WebP/JPEG: reduz o tamanho e descarta
 * qualquer coisa que não seja pixel (metadados, EXIF com GPS, scripts de SVG — SVG nem é aceito).
 */

const DB_NAME = 'tyto-device';
const STORE = 'background';
const KEY = 'image';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Este navegador não permite guardar imagens no aparelho.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir o armazenamento do aparelho.'));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? request.error);
      tx.onabort = () => reject(tx.error ?? new Error('Gravação cancelada.'));
    });
  } finally {
    db.close();
  }
}

export async function readDeviceBackground(): Promise<Blob | null> {
  try {
    const value = await run<unknown>('readonly', (store) => store.get(KEY));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

export async function removeDeviceBackground(): Promise<void> {
  try {
    await run('readwrite', (store) => store.delete(KEY));
  } catch {
    // Sem IndexedDB não há o que apagar.
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Valida, reduz e regrava a imagem escolhida; devolve o Blob já salvo no aparelho. */
export async function storeDeviceBackground(file: File): Promise<Blob> {
  if (!(DEVICE_IMAGE_LIMITS.acceptedTypes as readonly string[]).includes(file.type)) {
    throw new Error('Use uma imagem JPG, PNG, WebP ou GIF.');
  }
  if (file.size > DEVICE_IMAGE_LIMITS.maxInputBytes) {
    throw new Error(`A imagem deve ter no máximo ${DEVICE_IMAGE_LIMITS.maxInputBytes / 1024 / 1024} MB.`);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Não foi possível ler essa imagem.');
  }

  const size = fitWithin(bitmap.width, bitmap.height, DEVICE_IMAGE_LIMITS.maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível processar a imagem.');
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  // WebP onde houver (Safari antigo devolve PNG para webp: aí cai para JPEG).
  let blob = await canvasToBlob(canvas, 'image/webp', 0.82);
  if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', 0.82);
  if (!blob) throw new Error('Não foi possível processar a imagem.');
  if (blob.size > DEVICE_IMAGE_LIMITS.maxStoredBytes) {
    throw new Error('A imagem ficou grande demais mesmo reduzida. Tente outra.');
  }

  try {
    await run('readwrite', (store) => store.put(blob, KEY));
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
    throw new Error(
      quota
        ? 'O armazenamento do navegador está cheio. Libere espaço ou escolha um fundo da galeria.'
        : 'Este navegador não deixou guardar a imagem (modo anônimo?). Escolha um fundo da galeria.'
    );
  }
  return blob;
}
