/*
 * Runa do cartão de contrato no Tema Medieval: uma das 24 do Futhark antigo (bloco Unicode Runic,
 * U+16A0–U+16F0), no lugar do raio do canto superior esquerdo. O sorteio parte do id do contrato
 * (gerador determinístico), então o cartão não muda de runa a cada renderização, mas cada contrato
 * tem a sua. Só enfeite: não significa nada e não é gravado.
 */
export const ELDER_FUTHARK = [
  'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ',
  'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ',
] as const;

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

/** A runa do contrato: sempre a mesma para o mesmo id, e variada entre contratos. */
export function contractRune(id: string): string {
  const random = seededRandom(hashSeed(id));
  return ELDER_FUTHARK[Math.floor(random() * ELDER_FUTHARK.length)];
}
