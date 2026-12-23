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

/**
 * Mesmo alvo, a partir do acelerômetro (`accelerationIncludingGravity`, padrão do Chrome: em repouso aponta
 * para cima, então com a borda direita para baixo `x` é negativo). Serve onde o aparelho não entrega
 * `deviceorientation` (sem giroscópio). Sem gravidade medível (queda livre, sensor mudo), fica reto.
 */
export function anguloAlvoPorAceleracao(x: number | null, y: number | null, z: number | null, rotacaoTela = 0): number {
  if (x === null || y === null || z === null) return 0;
  const g = Math.hypot(x, y, z);
  if (!Number.isFinite(g) || g < 3) return 0;
  const rolagem = (Math.asin(limitar(-x / g, -1, 1)) * 180) / Math.PI;
  const inclinacao = (Math.atan2(y, z) * 180) / Math.PI; // em pé ≈ 90, deitado ≈ 0
  return anguloAlvo(rolagem, inclinacao, rotacaoTela);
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

const IMPULSO_POR_PIXEL = 1.5;
const DESLOCAMENTO_MAXIMO = 40;
const VELOCIDADE_MAXIMA = 120;

/**
 * Empurrão (graus/s) que o ponteiro dá ao papel ao passar `dx` pixels na horizontal. `alturaRelativa` é onde
 * o ponteiro está entre o pino (0) e a base do papel (1): quanto mais longe do pino, maior a alavanca.
 * Empurrar para a direita embaixo do pino gira o papel no sentido anti-horário (ângulo negativo).
 */
export function impulsoDoPonteiro(dx: number, alturaRelativa: number): number {
  const alavanca = limitar(alturaRelativa, 0.25, 1);
  return -limitar(dx, -DESLOCAMENTO_MAXIMO, DESLOCAMENTO_MAXIMO) * IMPULSO_POR_PIXEL * alavanca;
}

export function somarImpulso(estado: EstadoPendulo, impulso: number): EstadoPendulo {
  return { ...estado, velocidade: limitar(estado.velocidade + impulso, -VELOCIDADE_MAXIMA, VELOCIDADE_MAXIMA) };
}
