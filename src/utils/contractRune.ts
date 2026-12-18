/*
 * Runas do cartão de contrato no Tema Medieval: algumas das 24 do Futhark antigo (bloco Unicode Runic,
 * U+16A0–U+16F0), todas diferentes entre si, sempre no canto superior direito do cartão.
 * O sorteio parte do id do contrato (gerador determinístico), então o cartão não muda de runas a cada
 * renderização, mas cada contrato tem o seu desenho. Só enfeite: não significa nada e não é gravado.
 */
export const ELDER_FUTHARK = [
  'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ',
  'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ',
] as const;

export const RUNES_PER_CARD = 3;

/** mulberry32: gerador pseudoaleatório pequeno, determinístico a partir de uma semente. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Runas distintas para o contrato; o lugar delas é fixo (canto superior direito), só quais aparecem muda. */
export function contractRunes(id: string, count: number = RUNES_PER_CARD): string[] {
  const random = seededRandom(hashSeed(id));
  const pool = [...ELDER_FUTHARK];
  const picked: string[] = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return picked;
}
