import type { ScreenPoint } from '../../../utils/globe';
import type { EffectStyle, GeoPoint, MapEffect } from '../../../utils/mapFx';

/**
 * O que um desenhista de efeito precisa saber do mundo onde desenha. É a única ponte entre o motor de efeitos
 * e o globo: quem quiser usar os efeitos em outra tela só precisa entregar um `FxView` equivalente.
 */
export interface FxView {
  /** Ponto geográfico → tela (`z > 0` = voltado para quem olha). */
  project(point: GeoPoint): ScreenPoint;
  /** Arco entre dois pontos geográficos já projetado na tela (cada ponto leva o `z`). */
  arc(from: GeoPoint, to: GeoPoint): ScreenPoint[];
  /** Raio do globo na tela, em px (referência de tamanho). */
  radius: number;
  /** `prefers-reduced-motion`: sem movimento — o efeito vira um desenho estático. */
  reducedMotion: boolean;
}

export type FxDrawer<E extends MapEffect = MapEffect> = (ctx: CanvasRenderingContext2D, effect: E, style: EffectStyle, view: FxView) => void;
