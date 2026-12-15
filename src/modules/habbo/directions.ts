/*
 * Direções do avatar estilo Habbo: 0..7 em sentido horário (0 = costas, 2 = direita/leste, 4 = frente,
 * 6 = esquerda). Só 5 vistas são desenhadas; as outras saem espelhando, como no Habbo.
 */

export type HabboView = 'f' | 'fq' | 's' | 'bq' | 'b';
export type HabboDirection = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const HABBO_DIRECTIONS: readonly HabboDirection[] = [0, 1, 2, 3, 4, 5, 6, 7];

const VIEWS: Readonly<Record<HabboDirection, { view: HabboView; mirror: boolean }>> = {
  0: { view: 'b', mirror: false },
  1: { view: 'bq', mirror: false },
  2: { view: 's', mirror: false },
  3: { view: 'fq', mirror: false },
  4: { view: 'f', mirror: false },
  5: { view: 'fq', mirror: true },
  6: { view: 's', mirror: true },
  7: { view: 'bq', mirror: true },
};

export function viewForDirection(direction: HabboDirection): { view: HabboView; mirror: boolean } {
  return VIEWS[direction];
}

/** O corpo (tronco, roupas, pernas) só tem frente, lado e costas; a cabeça 3/4 usa o corpo mais próximo. */
export type HabboBodyView = 'f' | 's' | 'b';
const BODY_VIEW: Readonly<Record<HabboView, HabboBodyView>> = { f: 'f', fq: 'f', s: 's', bq: 'b', b: 'b' };
export const bodyViewOf = (view: HabboView): HabboBodyView => BODY_VIEW[view];

/** Gira para o lado pedido (+1 horário, -1 anti-horário), sempre dentro de 0..7. */
export function turn(direction: HabboDirection, step: 1 | -1): HabboDirection {
  return ((direction + step + 8) % 8) as HabboDirection;
}
