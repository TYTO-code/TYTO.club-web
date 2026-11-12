import { effectStyle, type MapEffect, type MapEffectKind } from '../../../utils/mapFx';
import { drawCommit } from './drawCommit';
import { drawConnection } from './drawConnection';
import { drawIgnite } from './drawIgnite';
import { drawPullRequest } from './drawPullRequest';
import { drawPulse } from './drawPulse';
import { drawReviewLink } from './drawReviewLink';
import {
  drawCiFailed,
  drawCiFixed,
  drawDracmasIssued,
  drawIssueClosed,
  drawRelease,
  drawReviewApproved,
  drawStreak,
} from './drawSignals';
import { drawTransfer } from './drawTransfer';
import type { FxDrawer, FxView } from './types';

/**
 * Registro de desenhistas por tipo de efeito. Efeito novo = tipo em `mapFx.ts` + estilo + um desenhista aqui;
 * o laço do globo só chama `drawEffect` e não muda.
 */
const DRAWERS: { [K in MapEffectKind]: FxDrawer<Extract<MapEffect, { kind: K }>> } = {
  pulse: drawPulse,
  connection: drawConnection,
  ignite: drawIgnite,
  transfer: drawTransfer,
  commit: drawCommit,
  pullRequest: drawPullRequest,
  reviewLink: drawReviewLink,
  reviewApproved: drawReviewApproved,
  issueClosed: drawIssueClosed,
  release: drawRelease,
  streak: drawStreak,
  ciFailed: drawCiFailed,
  ciFixed: drawCiFixed,
  dracmasIssued: drawDracmasIssued,
};

export function drawEffect(ctx: CanvasRenderingContext2D, effect: MapEffect, now: number, view: FxView): void {
  const style = effectStyle(effect, now);
  (DRAWERS[effect.kind] as FxDrawer)(ctx, effect, style, view);
}

export type { FxView } from './types';
