import { useEffect } from 'react';
import { readDeviceBackground } from '../services/deviceBackgroundStore';
import { backgroundCss, parseUserBackground } from '../utils/userBackground';

/*
 * Aplica o plano de fundo da conta (`users/{uid}.background`) no `<html>`: `data-user-bg` liga as
 * regras de `src/styles/base.scss` e as variáveis levam a cor/imagem. Sem escolha, o fundo do tema
 * volta. Montado uma vez em `App.tsx` com o `userData` que já vem do `onSnapshot` (nenhuma leitura extra).
 * `kind: 'device'` usa a imagem guardada neste aparelho (IndexedDB); sem ela, fica o fundo do tema.
 */

let deviceUrl: string | null = null;
let deviceUrlBlob: Blob | null = null;
let applySeq = 0;

/** URL `blob:` da imagem do aparelho, reaproveitada enquanto o Blob for o mesmo. */
function urlFor(blob: Blob | null): string | null {
  if (blob === deviceUrlBlob) return deviceUrl;
  if (deviceUrl) URL.revokeObjectURL(deviceUrl);
  deviceUrlBlob = blob;
  deviceUrl = blob ? URL.createObjectURL(blob) : null;
  return deviceUrl;
}

function setRoot(kind: string | null, css: { color: string; image: string } | null): void {
  const root = document.documentElement;
  if (!kind || !css) {
    delete root.dataset.userBg;
    root.style.removeProperty('--user-bg-color');
    root.style.removeProperty('--user-bg-image');
    return;
  }
  root.dataset.userBg = kind;
  root.style.setProperty('--user-bg-color', css.color);
  root.style.setProperty('--user-bg-image', css.image);
}

/**
 * Aplica um fundo. `deviceBlob` evita reler o IndexedDB quando quem chama já tem a imagem (prévia em
 * /configuracoes); sem ele, `device` lê a imagem guardada.
 */
export async function applyUserBackground(raw: unknown, deviceBlob?: Blob | null): Promise<void> {
  const seq = ++applySeq;
  const background = parseUserBackground(raw);
  if (!background) {
    setRoot(null, null);
    return;
  }
  let url: string | null = null;
  if (background.kind === 'device') {
    const blob = deviceBlob !== undefined ? deviceBlob : await readDeviceBackground();
    if (seq !== applySeq) return; // outra escolha chegou enquanto lia
    url = urlFor(blob);
  }
  setRoot(background.kind, backgroundCss(background, new Date(), url));
}

export function useUserBackground(raw: unknown): void {
  const key = JSON.stringify(raw ?? null);
  useEffect(() => {
    void applyUserBackground(JSON.parse(key));
  }, [key]);
}
