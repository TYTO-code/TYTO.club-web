import md5 from 'blueimp-md5';

export type HashAlgorithm = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512';

export const HASH_ALGORITHMS: HashAlgorithm[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'];

// Rótulos exibidos na interface, sem hífen (o Web Crypto API exige o nome
// do algoritmo com hífen, então HASH_ALGORITHMS não pode ser alterado).
export const HASH_ALGORITHM_LABELS: Record<HashAlgorithm, string> = {
  MD5: 'MD5',
  'SHA-1': 'SHA1',
  'SHA-256': 'SHA256',
  'SHA-512': 'SHA512',
};

async function digestHex(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512', text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest(algorithm, encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeHashes(text: string): Promise<Record<HashAlgorithm, string>> {
  if (!text) {
    return { MD5: '', 'SHA-1': '', 'SHA-256': '', 'SHA-512': '' };
  }

  const [sha1, sha256, sha512] = await Promise.all([
    digestHex('SHA-1', text),
    digestHex('SHA-256', text),
    digestHex('SHA-512', text),
  ]);

  return {
    MD5: md5(text),
    'SHA-1': sha1,
    'SHA-256': sha256,
    'SHA-512': sha512,
  };
}
