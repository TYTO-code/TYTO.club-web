/**
 * Física do papel preso por um pino (puro, sem DOM). O papel pende do pino como um pêndulo amortecido:
 * quando o celular rola para um lado, o alvo do papel é o lado oposto (a gravidade o mantém na vertical),
 * e a mola com amortecimento faz ele balançar até assentar.
 */
export const ANGULO_MAXIMO = 14;
export const FATOR_INCLINACAO = 0.5;
/** Rigidez e amortecimento da mola (ω ≈ 7,7 rad/s, ζ ≈ 0,3: balança uma ou duas vezes e assenta). */
export const RIGIDEZ = 60;
export const AMORTECIMENTO = 5;
const PASSO_MAXIMO = 0.05;
const LIMITE_REPOUSO = 0.02;

export interface EstadoPendulo {
  angulo: number;
  velocidade: number;
}

const limitar = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor));

/**
 * Ângulo (graus, positivo = horário) que o papel busca. `gamma` é a rolagem do aparelho (positivo com a borda
 * direita para baixo) e `beta` a inclinação frente/trás: com o aparelho deitado a rolagem é ruído, então o
 * efeito some aos poucos. Só vale em pé (tela sem rotação); sem leitura, o papel fica reto.
 */
export function anguloAlvo(gamma: number | null, beta: number | null, rotacaoTela = 0): number {
  if (gamma === null || !Number.isFinite(gamma) || rotacaoTela !== 0) return 0;
  const peso = beta === null || !Number.isFinite(beta) ? 1 : limitar((Math.abs(beta) - 10) / 30, 0, 1);
  return limitar(-gamma * FATOR_INCLINACAO, -ANGULO_MAXIMO, ANGULO_MAXIMO) * peso;
}

/** Um passo de `dt` segundos (limitado, para uma aba que volta do fundo não dar um salto). */
export function passoPendulo(estado: EstadoPendulo, alvo: number, dt: number): EstadoPendulo {
  const passo = limitar(dt, 0, PASSO_MAXIMO);
  const aceleracao = -RIGIDEZ * (estado.angulo - alvo) - AMORTECIMENTO * estado.velocidade;
  const velocidade = estado.velocidade + aceleracao * passo;
  const angulo = limitar(estado.angulo + velocidade * passo, -ANGULO_MAXIMO * 1.3, ANGULO_MAXIMO * 1.3);
  return { angulo, velocidade };
}

export function emRepouso(estado: EstadoPendulo, alvo: number): boolean {
  return Math.abs(estado.angulo - alvo) < LIMITE_REPOUSO && Math.abs(estado.velocidade) < LIMITE_REPOUSO;
}
