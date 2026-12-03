/*
 * Página /app (download do app Android). Só leitura da resposta da TYTO.club-API
 * (`/api/app/update`): quem pode baixar e qual é o arquivo decide a API.
 */

export interface AppRelease {
  versionName: string;
  versionCode: number;
  sizeBytes: number;
}

/**
 * Só versão, build e tamanho: o texto do release (mensagem de commit/PR do CI) nunca aparece na página,
 * mesmo que uma API antiga ainda mande `notes`.
 * `null` quando a API ainda não tem versão publicada ou a resposta vem malformada. */
export function parseAppRelease(data: unknown): AppRelease | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (typeof d.versionName !== 'string' || typeof d.versionCode !== 'number') return null;
  return {
    versionName: d.versionName,
    versionCode: d.versionCode,
    sizeBytes: typeof d.sizeBytes === 'number' && d.sizeBytes > 0 ? d.sizeBytes : 0,
  };
}

export function formatSize(bytes: number): string {
  return bytes > 0 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : '';
}

/** O link do APK tem de ser https (vem assinado do GitHub); qualquer outra coisa é recusada. */
export function isSafeDownloadUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export type DevicePlatform = 'android' | 'ios' | 'other';

export function detectPlatform(userAgent: string): DevicePlatform {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  return 'other';
}
