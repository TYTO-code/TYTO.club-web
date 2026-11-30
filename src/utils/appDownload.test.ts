import { describe, expect, it } from 'vitest';
import { detectPlatform, formatSize, isSafeDownloadUrl, parseAppRelease } from './appDownload';

describe('parseAppRelease', () => {
  it('lê a versão publicada', () => {
    expect(parseAppRelease({ versionName: '0.1.0', versionCode: 7, notes: 'x', sizeBytes: 1048576 })).toEqual({
      versionName: '0.1.0', versionCode: 7, notes: 'x', sizeBytes: 1048576,
    });
  });
  it('sem versão ou malformada vira null', () => {
    expect(parseAppRelease(null)).toBeNull();
    expect(parseAppRelease({ versionName: '0.1.0' })).toBeNull();
  });
});

describe('isSafeDownloadUrl', () => {
  it('só aceita https', () => {
    expect(isSafeDownloadUrl('https://example.com/a.apk')).toBe(true);
    expect(isSafeDownloadUrl('http://example.com/a.apk')).toBe(false);
    expect(isSafeDownloadUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeDownloadUrl(undefined)).toBe(false);
  });
});

describe('formatSize e detectPlatform', () => {
  it('formata MB e reconhece o aparelho', () => {
    expect(formatSize(31457280)).toBe('30.0 MB');
    expect(formatSize(0)).toBe('');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14)')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (X11; Linux x86_64)')).toBe('other');
  });
});
