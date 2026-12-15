#!/usr/bin/env node
/**
 * Gera os sprites do avatar estilo Habbo (módulo `src/modules/habbo`) em
 * `public/habbo/v1/<vista>/<tipo>_<peça>.svg`.
 *
 * Como no Habbo (https://dev.to/trickstival/habbo-avatar-rendering-basics-4cg6), o personagem é uma
 * pilha de camadas por tipo de peça (hd cabeça/corpo, hr cabelo, ha chapéu, ch camisa, lg calça, sh
 * sapato), e cada peça tem um sprite por direção. Aqui o desenho é nosso (grade 24 × 40, 1 unidade =
 * 1 pixel, proporção "chibi"), feito por código: nada de sprite do Habbo.
 *
 * Vistas desenhadas: `f` frente, `fq` frente 3/4, `s` lado (olhando para a direita), `bq` costas 3/4 e
 * `b` costas. As outras direções saem espelhando (`directions.ts`). Cabeça, cabelo e chapéu existem nas
 * cinco vistas; o corpo (tronco, roupas, pernas) só em `f`, `s` e `b` (3/4 usa o corpo de frente ou de
 * costas, com a cabeça virada).
 *
 * Cores: variáveis CSS por tipo (`--habbo-hd`, `--habbo-hr`, `--habbo-ha`, `--habbo-ch`, `--habbo-lg`,
 * `--habbo-sh`), preenchidas no navegador com o hex da paleta do catálogo da API. Contorno e sombra
 * são calculados por pixel (borda escurece, uma coluna de sombra à direita, brilho em cima).
 *
 * Mudou um desenho? `node scripts/gerar-habbo-sprites.mjs`. Mudou de forma incompatível uma peça que
 * já existe? Suba a versão (v1 → v2) aqui e em `HABBO_ASSET_VERSION` (`src/modules/habbo/sprites.ts`).
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 'v1';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'habbo', VERSION);
const W = 24;
const MX = W - 1; // espelho: x ↔ 23 − x

// ---------- tokens e camadas ----------
// Token = `base` ou `base|flags`. flags: `!` sem contorno automático, `~` meio transparente,
// `o` `>` `<` forçam contorno/sombra/brilho, `a` (interno) já processado.
const FILL = {
  HD: 'var(--habbo-hd,#f1c27d)',
  HR: 'var(--habbo-hr,#3b2a20)',
  HA: 'var(--habbo-ha,#7c3aed)',
  CH: 'var(--habbo-ch,#1e40af)',
  LG: 'var(--habbo-lg,#1e3a8a)',
  SH: 'var(--habbo-sh,#64748b)',
  K: '#2a1d2e',
  W: '#f8fafc',
};
const OVERLAY = { o: ['#0f0a1a', 0.42], '>': ['#1e0b3a', 0.3], '<': ['#ffffff', 0.22] };
const parse = (token) => {
  const [base, flags = ''] = token.split('|');
  return { base, flags };
};

class Layer {
  constructor() {
    this.m = new Map();
  }
  set(x, y, t) {
    this.m.set(`${x},${y}`, t);
  }
  del(x, y) {
    this.m.delete(`${x},${y}`);
  }
  has(x, y) {
    return this.m.has(`${x},${y}`);
  }
  /** Desloca tudo `dx` pixels (a cabeça 3/4 vira para o lado). */
  shifted(dx) {
    const out = new Layer();
    for (const [key, t] of this.m) {
      const [x, y] = key.split(',').map(Number);
      out.set(x + dx, y, t);
    }
    return out;
  }
  merge(other) {
    for (const [k, t] of other.m) this.m.set(k, t);
    return this;
  }
}

const span = (L, y, x0, x1, t) => {
  for (let x = x0; x <= x1; x += 1) L.set(x, y, t);
};
const sym = (L, y, x0, x1, t) => {
  span(L, y, x0, x1, t);
  span(L, y, MX - x1, MX - x0, t);
};
const block = (L, y0, y1, x0, x1, t) => {
  for (let y = y0; y <= y1; y += 1) span(L, y, x0, x1, t);
};
const symBlock = (L, y0, y1, x0, x1, t) => {
  for (let y = y0; y <= y1; y += 1) sym(L, y, x0, x1, t);
};

function autoShade(L) {
  const edge = (x, y) => !L.has(x - 1, y) || !L.has(x + 1, y) || !L.has(x, y - 1) || !L.has(x, y + 1);
  const next = new Map();
  for (const [key, token] of L.m) {
    const { base, flags } = parse(token);
    if (flags.includes('!') || flags.includes('a')) {
      next.set(key, token);
      continue;
    }
    const [x, y] = key.split(',').map(Number);
    let mod = '';
    if (edge(x, y)) mod = 'o';
    else if (L.has(x + 1, y) && edge(x + 1, y)) mod = '>';
    else if (L.has(x, y - 1) && edge(x, y - 1)) mod = '<';
    next.set(key, `${base}|${flags}${mod}a`);
  }
  L.m = next;
}

function rects(L) {
  const rows = new Map();
  for (const [key, token] of L.m) {
    const [x, y] = key.split(',').map(Number);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push([x, token]);
  }
  const out = [];
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const cells = rows.get(y).sort((a, b) => a[0] - b[0]);
    let i = 0;
    while (i < cells.length) {
      let j = i;
      while (j + 1 < cells.length && cells[j + 1][0] === cells[j][0] + 1 && cells[j + 1][1] === cells[i][1]) j += 1;
      const { base, flags } = parse(cells[i][1]);
      const attrs = `x="${cells[i][0]}" y="${y}" width="${j - i + 1}" height="1"`;
      out.push(`<rect ${attrs} fill="${FILL[base] ?? base}"${flags.includes('~') ? ' fill-opacity=".5"' : ''}/>`);
      for (const f of flags) if (OVERLAY[f]) out.push(`<rect ${attrs} fill="${OVERLAY[f][0]}" fill-opacity="${OVERLAY[f][1]}"/>`);
      i = j + 1;
    }
  }
  return out.join('');
}

// ---------- geometria do corpo (por vista de corpo) ----------
const BODY = {
  f: { torso: [8, 15], arms: [[6, 7], [16, 17]], legs: [[8, 10], [13, 15]], shoes: [[7, 10], [13, 16]] },
  b: { torso: [8, 15], arms: [[6, 7], [16, 17]], legs: [[8, 10], [13, 15]], shoes: [[7, 10], [13, 16]] },
  s: { torso: [9, 14], arms: [[10, 12]], legs: [[9, 13]], shoes: [[9, 15]] },
};
const TORSO_Y0 = 14;
const TORSO_Y1 = 22;
const HAND_Y1 = 24;
const HIP_Y1 = 24;
const LEG_Y0 = 25;
const LEG_Y1 = 33;
const SHOE_Y0 = 34;
const SHOE_Y1 = 36;
/** Vista do corpo usada por cada vista da cabeça. */
const BODY_OF = { f: 'f', fq: 'f', s: 's', bq: 'b', b: 'b' };
const HEAD_DX = { f: 0, fq: 1, s: 0, bq: 1, b: 0 };

// ---------- hd: cabeça + corpo ----------

function headShape(L, part, dx = 0) {
  const square = part === 2;
  for (let y = 2; y <= 12; y += 1) {
    let [x0, x1] = [6, 17];
    if (y === 2 || y === 12) [x0, x1] = square ? [7, 16] : [8, 15];
    span(L, y, x0 + dx, x1 + dx, 'HD');
  }
  span(L, 13, 11 + dx, 12 + dx, 'HD|>!'); // pescoço
  sym(L, 7, 5, 5, 'HD'); // orelhas (sob o cabelo, de frente)
  sym(L, 8, 5, 5, 'HD');
  if (dx) {
    // 3/4: a orelha do lado de trás some e a da frente fica por cima do cabelo
    L.del(5, 7);
    L.del(5, 8);
  }
}

function faceFront(L, dx = 0) {
  const eyeShift = dx * 2;
  for (const x of [9, 14]) block(L, 7, 8, x + eyeShift, x + eyeShift, 'K|!');
  L.set(9 + eyeShift, 7, 'W|!');
  L.set(14 + eyeShift, 7, 'W|!');
  span(L, 10, 11 + eyeShift, 12 + eyeShift, '#b4534b|!');
}

function faceSide(L) {
  L.set(17, 8, 'HD|>'); // nariz
  block(L, 7, 8, 14, 14, 'K|!');
  L.set(14, 7, 'W|!');
  L.set(16, 10, '#b4534b|!');
  block(L, 7, 8, 10, 11, 'HD|>!'); // orelha
  L.set(10, 7, 'HD|<!');
}

function bodyBase(L, bv) {
  const g = BODY[bv];
  block(L, TORSO_Y0, TORSO_Y1, g.torso[0], g.torso[1], 'HD');
  for (const [x0, x1] of g.arms) block(L, TORSO_Y0 + 1, HAND_Y1, x0, x1, 'HD');
  block(L, TORSO_Y1 + 1, HIP_Y1, g.torso[0], g.torso[1], 'HD');
  for (const [x0, x1] of g.legs) block(L, LEG_Y0, LEG_Y1, x0, x1, 'HD');
  autoShade(L);
  block(L, TORSO_Y1 + 1, TORSO_Y1 + 2, g.torso[0], g.torso[1], '#6b7280|!'); // cueca
}

function hdLayer(view, part) {
  const L = new Layer();
  const bv = BODY_OF[view];
  const head = new Layer();
  const dx = HEAD_DX[view];
  headShape(head, part, dx);
  if (view === 's') {
    head.del(5, 7);
    head.del(5, 8);
    faceSide(head);
  }
  autoShade(head);
  if (view === 'f') faceFront(head, 0);
  if (view === 'fq') faceFront(head, 1);
  bodyBase(L, bv);
  return L.merge(head);
}

// ---------- hr: cabelo ----------
// Cada estilo devolve {back, front} para a vista pedida. Cabeça: x 6..17, y 2..12.

function hairFront(style) {
  const L = new Layer();
  const B = new Layer();
  switch (style) {
    case 'short':
      sym(L, 1, 8, 11, 'HR');
      sym(L, 2, 6, 11, 'HR');
      block(L, 3, 4, 6, 17, 'HR');
      span(L, 5, 6, 9, 'HR');
      span(L, 5, 13, 17, 'HR');
      sym(L, 6, 6, 6, 'HR');
      sym(L, 7, 6, 6, 'HR');
      break;
    case 'long':
      sym(L, 1, 8, 11, 'HR');
      sym(L, 2, 6, 11, 'HR');
      block(L, 3, 4, 6, 17, 'HR');
      span(L, 5, 6, 10, 'HR');
      span(L, 5, 13, 17, 'HR');
      symBlock(L, 6, 15, 6, 7, 'HR');
      block(B, 3, 19, 5, 18, 'HR');
      break;
    case 'curly':
      sym(L, 0, 8, 11, 'HR');
      sym(L, 1, 6, 11, 'HR');
      block(L, 2, 5, 5, 18, 'HR');
      sym(L, 6, 5, 7, 'HR');
      sym(L, 7, 5, 6, 'HR');
      for (const [x, y] of [[8, 2], [14, 1], [11, 3]]) L.set(x, y, 'HR|>!');
      break;
    case 'spiky':
      for (const x of [7, 10, 13, 16]) block(L, 0, 1, x, x, 'HR');
      block(L, 2, 4, 6, 17, 'HR');
      span(L, 5, 6, 8, 'HR');
      span(L, 5, 12, 14, 'HR');
      span(L, 5, 16, 17, 'HR');
      sym(L, 6, 6, 6, 'HR');
      break;
    case 'mohawk':
      block(L, 0, 4, 10, 13, 'HR');
      block(L, 5, 6, 11, 12, 'HR');
      sym(L, 4, 6, 6, 'HR|!~');
      break;
    default:
      break;
  }
  return { front: L, back: B };
}

/** Costas: o cabelo cobre a nuca inteira. */
function hairBack(style) {
  const L = new Layer();
  switch (style) {
    case 'short':
      sym(L, 1, 8, 11, 'HR');
      block(L, 2, 10, 6, 17, 'HR');
      sym(L, 11, 7, 11, 'HR');
      break;
    case 'long':
      sym(L, 1, 8, 11, 'HR');
      block(L, 2, 19, 5, 18, 'HR');
      sym(L, 20, 7, 11, 'HR');
      break;
    case 'curly':
      sym(L, 0, 8, 11, 'HR');
      sym(L, 1, 6, 11, 'HR');
      block(L, 2, 11, 5, 18, 'HR');
      sym(L, 12, 7, 11, 'HR');
      for (const [x, y] of [[8, 4], [15, 6], [10, 8]]) L.set(x, y, 'HR|>!');
      break;
    case 'spiky':
      for (const x of [7, 10, 13, 16]) block(L, 0, 1, x, x, 'HR');
      block(L, 2, 9, 6, 17, 'HR');
      sym(L, 10, 7, 11, 'HR');
      break;
    case 'mohawk':
      block(L, 0, 8, 10, 13, 'HR');
      sym(L, 5, 6, 7, 'HR|!~');
      break;
    default:
      break;
  }
  return L;
}

function hairSide(style) {
  const L = new Layer();
  const B = new Layer();
  switch (style) {
    case 'short':
      span(L, 1, 9, 14, 'HR');
      span(L, 2, 7, 16, 'HR');
      block(L, 3, 5, 7, 16, 'HR');
      block(L, 6, 8, 7, 9, 'HR');
      span(L, 6, 15, 16, 'HR');
      break;
    case 'long':
      span(L, 1, 9, 14, 'HR');
      span(L, 2, 7, 16, 'HR');
      block(L, 3, 5, 7, 16, 'HR');
      block(L, 6, 17, 6, 10, 'HR');
      span(L, 6, 15, 16, 'HR');
      break;
    case 'curly':
      span(L, 0, 9, 14, 'HR');
      span(L, 1, 7, 16, 'HR');
      block(L, 2, 5, 5, 17, 'HR');
      block(L, 6, 9, 5, 9, 'HR');
      L.set(9, 2, 'HR|>!');
      L.set(13, 1, 'HR|>!');
      break;
    case 'spiky':
      for (const x of [8, 11, 14]) block(L, 0, 1, x, x, 'HR');
      block(L, 2, 4, 7, 16, 'HR');
      block(L, 5, 7, 7, 9, 'HR');
      span(L, 5, 15, 16, 'HR');
      break;
    case 'mohawk':
      block(L, 0, 4, 9, 14, 'HR');
      block(L, 5, 6, 8, 11, 'HR');
      break;
    default:
      break;
  }
  return { front: L, back: B };
}

function hrLayers(view, part) {
  const style = ['short', 'long', 'curly', 'spiky', 'mohawk'][part - 1];
  let groups;
  if (view === 'f') groups = hairFront(style);
  else if (view === 'fq') {
    const g = hairFront(style);
    groups = { front: g.front.shifted(1), back: g.back.shifted(1) };
  } else if (view === 's') groups = hairSide(style);
  else if (view === 'b') groups = { front: hairBack(style), back: new Layer() };
  else groups = { front: hairBack(style).shifted(1), back: new Layer() };
  return groups;
}

// ---------- ha: chapéu ----------

function haLayer(view, part) {
  const L = new Layer();
  const cap = part === 1;
  if (view === 's') {
    if (cap) {
      block(L, 0, 4, 7, 16, 'HA');
      span(L, 3, 17, 20, 'HA|>'); // aba para a frente
      span(L, 4, 17, 20, 'HA|>');
    } else {
      block(L, 0, 5, 6, 17, 'HA');
      block(L, 4, 5, 6, 17, 'HA|>!');
    }
    return L;
  }
  const front = view === 'f' || view === 'fq';
  if (cap) {
    sym(L, 0, 8, 11, 'HA');
    block(L, 1, 4, 6, 17, 'HA');
    if (front) {
      sym(L, 5, 6, 11, 'HA|>');
      sym(L, 6, 8, 11, 'HA|>');
    }
  } else {
    sym(L, 0, 9, 11, 'HA');
    block(L, 1, 3, 6, 17, 'HA');
    block(L, 4, 5, 5, 18, 'HA|>!');
    for (let x = 5; x <= 18; x += 2) block(L, 4, 5, x, x, 'HA|o!');
  }
  return view === 'fq' || view === 'bq' ? L.shifted(1) : L;
}

// ---------- ch: camisa ----------

function chLayer(bv, part) {
  const L = new Layer();
  const g = BODY[bv];
  const [t0, t1] = g.torso;
  const sleeveEnd = part === 1 ? TORSO_Y0 + 4 : TORSO_Y1;
  block(L, TORSO_Y0, TORSO_Y1, t0, t1, 'CH');
  for (const [x0, x1] of g.arms) block(L, TORSO_Y0, sleeveEnd, x0, x1, 'CH');
  // decote
  if (bv === 'f') {
    span(L, TORSO_Y0, 11, 12, 'HD|>!');
    if (part === 3) span(L, TORSO_Y0 + 1, 11, 12, 'HD|>!');
  }
  if (bv === 's') L.del(13, TORSO_Y0);
  // punhos
  for (const [x0, x1] of g.arms) span(L, sleeveEnd, x0, x1, 'CH|>');
  if (part === 2) {
    // moletom: bolso canguru dividido na frente, capuz atrás
    if (bv === 'f') {
      span(L, 20, 9, 14, 'CH|>!');
      block(L, 21, 22, 11, 12, 'K|!~');
    }
    if (bv === 'b') sym(L, TORSO_Y0 - 1, 8, 10, 'CH');
    span(L, TORSO_Y1, t0, t1, 'CH|>!');
  }
  if (part === 3) {
    // jaqueta: gola, zíper e bolsos
    if (bv === 'f') {
      block(L, TORSO_Y0 + 1, TORSO_Y1, 11, 11, '#cbd5e1|!');
      block(L, TORSO_Y0 + 1, TORSO_Y1, 12, 12, 'K|!');
      sym(L, TORSO_Y0, 9, 10, 'CH|<!');
      sym(L, 20, 9, 9, 'K|!~');
    }
    if (bv === 'b') block(L, TORSO_Y0, TORSO_Y0, 8, 15, 'CH|<!');
    span(L, TORSO_Y1, t0, t1, 'CH|>!');
  }
  return L;
}

// ---------- lg: calça ----------

function lgLayer(bv, part) {
  const L = new Layer();
  const g = BODY[bv];
  const [t0, t1] = g.torso;
  const end = part === 2 ? 28 : LEG_Y1;
  block(L, TORSO_Y1 + 1, HIP_Y1, t0, t1, 'LG');
  if (part === 3) {
    // saia: abre para baixo
    for (let y = TORSO_Y1 + 1; y <= 28; y += 1) span(L, y, t0 - (y > 25 ? 1 : 0), t1 + (y > 25 ? 1 : 0), 'LG');
    span(L, 28, t0 - 1, t1 + 1, 'LG|>');
    return L;
  }
  for (const [x0, x1] of g.legs) block(L, LEG_Y0, end, x0, x1, 'LG');
  span(L, TORSO_Y1 + 1, t0, t1, 'LG|>!'); // cós
  span(L, end, g.legs[0][0], g.legs[g.legs.length - 1][1], 'LG|>');
  return L;
}

// ---------- sh: sapato ----------

function shLayer(bv, part) {
  const L = new Layer();
  const g = BODY[bv];
  const boots = part === 2;
  g.shoes.forEach(([x0, x1], i) => {
    const [l0, l1] = g.legs[i];
    if (boots) block(L, 30, 33, l0, l1, 'SH|>');
    block(L, SHOE_Y0, SHOE_Y1 - 1, x0, x1, 'SH');
    span(L, SHOE_Y1, x0, x1, 'K|!');
    if (!boots && bv !== 's') span(L, SHOE_Y0 + 1, x0 + 1, x1 - 1, 'W|!~');
  });
  return L;
}

// ---------- gravação ----------

rmSync(ROOT, { recursive: true, force: true });
let count = 0;
function write(view, name, groups) {
  const target = join(ROOT, view, `${name}.svg`);
  mkdirSync(dirname(target), { recursive: true });
  const body = Object.entries(groups)
    .map(([id, layer]) => {
      autoShade(layer);
      return `<g id="${id}">${rects(layer)}</g>`;
    })
    .join('');
  writeFileSync(target, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 40" shape-rendering="crispEdges">${body}</svg>\n`);
  count += 1;
}

for (const view of ['f', 'fq', 's', 'bq', 'b']) {
  for (const part of [1, 2]) write(view, `hd_${part}`, { layer: hdLayer(view, part) });
  for (const part of [1, 2, 3, 4, 5]) write(view, `hr_${part}`, hrLayers(view, part));
  for (const part of [1, 2]) write(view, `ha_${part}`, { layer: haLayer(view, part) });
}
for (const view of ['f', 's', 'b']) {
  for (const part of [1, 2, 3]) {
    write(view, `ch_${part}`, { layer: chLayer(view, part) });
    write(view, `lg_${part}`, { layer: lgLayer(view, part) });
  }
  for (const part of [1, 2]) write(view, `sh_${part}`, { layer: shLayer(view, part) });
}
console.log(`${count} sprites em ${ROOT}`);
