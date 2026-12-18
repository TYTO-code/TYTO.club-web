/*
 * Runas do cartão de contrato no Tema Medieval: algumas das 24 do Futhark antigo (bloco Unicode Runic,
 * U+16A0–U+16F0), todas diferentes entre si, espalhadas em posições sorteadas no canto superior esquerdo.
 * O sorteio parte do id do contrato (gerador determinístico), então o cartão não muda de runas a cada
 * renderização, mas cada contrato tem o seu desenho. Só enfeite: não significa nada e não é gravado.
 */
export const ELDER_FUTHARK = [
  'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ',
  'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ',
] as const;

export const RUNES_PER_CARD = 4;

export interface PlacedRune {
  rune: string;
  /** Posição dentro do quadrante superior esquerdo, em % do cartão. */
  top: number;
  left: number;
  /** Tamanho em rem. */
  size: number;
  /** Rotação em graus e atraso do brilho em segundos. */
  tilt: number;
  delay: number;
}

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

/** Runas distintas e suas posições, na faixa de cima e à esquerda (até 38% da largura e 52% da altura). */
export function contractRunes(id: string, count: number = RUNES_PER_CARD): PlacedRune[] {
  const random = seededRandom(hashSeed(id));
  const pool = [...ELDER_FUTHARK];
  const placed: PlacedRune[] = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const pick = Math.floor(random() * pool.length);
    const [rune] = pool.splice(pick, 1);
    placed.push({
      rune,
      top: Math.round(random() * 52),
      left: Math.round(random() * 38),
      size: Math.round((1.4 + random() * 1.6) * 10) / 10,
      tilt: Math.round((random() - 0.5) * 36),
      delay: Math.round(random() * 30) / 10,
    });
  }
  return placed;
}
