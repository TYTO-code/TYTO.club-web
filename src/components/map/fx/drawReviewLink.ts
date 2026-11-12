import type { ReviewLinkEffect } from '../../../utils/mapFx';
import { drawTransfer } from './drawTransfer';
import type { FxDrawer } from './types';

/**
 * Review cruzado: o mesmo lampejo que atravessa o arco da transferência, em verde (a cor do "aprovado"),
 * de quem revisou até quem escreveu. Reaproveita o desenhista em vez de duplicar o traçado do arco.
 */
export const drawReviewLink: FxDrawer<ReviewLinkEffect> = (ctx, effect, style, view) =>
  drawTransfer(ctx, { kind: 'transfer', id: effect.id, startedAt: effect.startedAt, from: effect.from, to: effect.to, color: '#34d399', sizeTier: 2 }, style, view);
