#!/usr/bin/env node
/**
 * Gera as camadas do avatar em PIXEL ART (uma pessoa de corpo inteiro, de frente) em
 * `public/avatar/v3/<camada>/<id>.svg`.
 *
 * O desenho é uma grade de 50 × 100 "pixels" de 8 unidades (viewBox 0 0 400 800, a mesma dos
 * desenhos anteriores), feita de `<rect>` sem antialias (`shape-rendering="crispEdges"`): nenhum
 * arquivo de imagem, nada gerado por IA, e a mesma API de camadas (`<use href="arquivo.svg#grupo">`).
 * Os ids e a estrutura são os de `src/utils/avatar.ts` (`AVATAR_DRAWINGS`), então o que o membro já
 * salvou continua valendo: só o traço muda.
 *
 * Cores: variáveis CSS (`--avatar-skin`, `--avatar-hair`, `--avatar-top`, `--avatar-bottom`,
 * `--avatar-badge`), como antes — trocar cor não gera arquivo. O contorno e a sombra são
 * calculados aqui: o pixel de borda de cada peça escurece (contorno "seletivo"), o pixel logo antes
 * da borda direita ganha uma sombra e o logo abaixo da borda de cima ganha um brilho (luz do alto à
 * esquerda). Tudo é uma camada translúcida por cima da cor da variável, então vale para qualquer cor.
 *
 * Mudou um desenho? Rode `node scripts/gerar-avatares-pixel.mjs`. Mudou de forma incompatível um id
 * que já existe? Suba a versão (v3 → v4) aqui e em `AVATAR_ASSET_VERSION` (`src/utils/avatar.ts`)
 * para o cache longo do navegador não servir o desenho antigo.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 'v3';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'avatar', VERSION);
const U = 8; // lado do pixel na viewBox
const OY = 12; // linhas em branco no alto (a cabeça fica no quadro do busto)
const MX = 49; // espelho: x ↔ 49 − x

// ---------- cores e tokens ----------
// Token = `base` ou `base|flags`. base: S pele, H cabelo, T roupa de cima, B roupa de baixo,
// M insígnia, K tinta, W branco, ou um hex. flags: `!` não calcula contorno/sombra, `~` meio
// transparente, `o` `>` `<` forçam contorno/sombra/brilho.
const FILL = {
  S: 'var(--avatar-skin,#f1c9a5)',
  H: 'var(--avatar-hair,#3b2a20)',
  T: 'var(--avatar-top,#1e293b)',
  B: 'var(--avatar-bottom,#1e3a8a)',
  M: 'var(--avatar-badge,#a78bfa)',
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
  set(x, y, token) {
    this.m.set(`${x},${y}`, token);
  }
  del(x, y) {
    this.m.delete(`${x},${y}`);
  }
  has(x, y) {
    return this.m.has(`${x},${y}`);
  }
  get size() {
    return this.m.size;
  }
}

const span = (L, y, x0, x1, token) => {
  for (let x = x0; x <= x1; x += 1) L.set(x, y, token);
};
/** Preenche o trecho e o espelho dele (x0..x1 do lado esquerdo). */
const sym = (L, y, x0, x1, token) => {
  span(L, y, x0, x1, token);
  span(L, y, MX - x1, MX - x0, token);
};
const block = (L, y0, y1, x0, x1, token, mirror = false) => {
  for (let y = y0; y <= y1; y += 1) (mirror ? sym : span)(L, y, x0, x1, token);
};
const cut = (L, y, x0, x1) => {
  for (let x = x0; x <= x1; x += 1) L.del(x, y);
};
/** Pinta um desenho em texto: cada letra vira o token da legenda, `.` é vazio. */
const stamp = (L, x0, y0, rows, legend) =>
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => ch !== '.' && L.set(x0 + dx, y0 + dy, legend[ch])));
const ellipse = (L, cx, cy, rx, ry, token, keep = () => true) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && keep(x, y)) L.set(x, y, token);
};

/** Contorno e sombra automáticos (só em tokens sem `!`). */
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

/** Agrupa pixels vizinhos de mesmo estilo em retângulos por linha. */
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
      const fill = FILL[base] ?? base;
      const x = cells[i][0] * U;
      const w = (j - i + 1) * U;
      const attrs = `x="${x}" y="${(y + OY) * U}" width="${w}" height="${U}"`;
      out.push(`<rect ${attrs} fill="${fill}"${flags.includes('~') ? ' fill-opacity=".5"' : ''}/>`);
      for (const f of flags) {
        if (OVERLAY[f]) out.push(`<rect ${attrs} fill="${OVERLAY[f][0]}" fill-opacity="${OVERLAY[f][1]}"/>`);
      }
      i = j + 1;
    }
  }
  return out.join('');
}

// ---------- medidas ----------
// tl = primeira coluna do tronco; aw = largura do braço; lw = largura da perna.
const BODIES = {
  body_01: { tl: 20, aw: 2, lw: 4 },
  body_02: { tl: 19, aw: 3, lw: 5 },
  body_03: { tl: 17, aw: 4, lw: 7 },
};
const trOf = (b) => MX - b.tl;
const TORSO_Y0 = 24;
const TORSO_Y1 = 43;
const HIP_Y0 = 44;
const LEG_Y0 = 47;
const LEG_Y1 = 75;
const HEAD = { 4: [18, 31], 5: [17, 32], 20: [17, 32], 21: [18, 31] };
const headSpan = (y) => HEAD[y] ?? [16, 33];

// ---------- corpo ----------

function bodyLayer(b) {
  const L = new Layer();
  const tr = trOf(b);
  // cabeça, orelhas, pescoço
  for (let y = 4; y <= 21; y += 1) span(L, y, ...headSpan(y), 'S');
  block(L, 12, 15, 15, 15, 'S', true);
  block(L, 22, 23, 23, 26, 'S|>!');
  // tronco, braços, mãos
  block(L, TORSO_Y0, TORSO_Y1, b.tl, tr, 'S');
  block(L, TORSO_Y0 + 1, 43, b.tl - b.aw, b.tl - 1, 'S', true);
  // quadril e pernas
  block(L, HIP_Y0, LEG_Y0 - 1, b.tl, tr, 'S');
  block(L, LEG_Y0, LEG_Y1, b.tl, b.tl + b.lw - 1, 'S', true);
  autoShade(L);
  // cueca, para quem não escolheu roupa de baixo
  block(L, HIP_Y0, HIP_Y0 + 2, b.tl, tr, '#6b7280|!');
  // rosto
  block(L, 11, 11, 19, 22, 'H|!', true); // sobrancelhas
  for (const x of [20, 21]) {
    block(L, 13, 15, x, x, 'K|!', true);
  }
  block(L, 13, 13, 20, 20, 'W|!', true); // brilho do olho
  L.set(25, 16, 'S|>!'); // nariz
  sym(L, 18, 24, 24, '#b4534b|!'); // boca
  sym(L, 17, 18, 18, '#fb7185|!~'); // bochecha
  return L;
}

// ---------- roupa de cima ----------

function torsoBase(b, sleeveEnd, { sleeves = true } = {}) {
  const L = new Layer();
  const tr = trOf(b);
  block(L, TORSO_Y0 + 1, TORSO_Y1, b.tl, tr, 'T');
  span(L, TORSO_Y0, b.tl + 1, tr - 1, 'T');
  if (sleeves) {
    block(L, TORSO_Y0, sleeveEnd, b.tl - b.aw, b.tl - 1, 'T', true);
    cut(L, TORSO_Y0, b.tl - b.aw, b.tl - b.aw);
    cut(L, TORSO_Y0, MX - (b.tl - b.aw), MX - (b.tl - b.aw));
    // costura do braço: sombra na face interna
    block(L, TORSO_Y0 + 3, sleeveEnd, b.tl - 1, b.tl - 1, 'T|>!');
    block(L, TORSO_Y0 + 3, sleeveEnd, MX - (b.tl - 1), MX - (b.tl - 1), 'T|<!');
  }
  return L;
}
const crewNeck = (L) => {
  cut(L, 24, 23, 26);
  cut(L, 25, 24, 25);
};
const vNeck = (L) => {
  cut(L, 24, 22, 27);
  cut(L, 25, 23, 26);
  cut(L, 26, 24, 25);
};
const hem = (L, b, y = TORSO_Y1) => span(L, y, b.tl, trOf(b), 'T|>');
const cuffs = (L, b, y, token = 'T|>') => {
  sym(L, y, b.tl - b.aw, b.tl - 1, token);
};

const TOPS = {
  tshirt(b) {
    const L = torsoBase(b, 31);
    crewNeck(L);
    cuffs(L, b, 31);
    return L;
  },
  tank_top(b) {
    const L = torsoBase(b, 0, { sleeves: false });
    const tr = trOf(b);
    for (let y = 24; y <= 26; y += 1) {
      cut(L, y, b.tl, b.tl + 1);
      cut(L, y, tr - 1, tr);
      cut(L, y, b.tl + 5, tr - 5);
    }
    cut(L, 27, 23, 26);
    cut(L, 28, 24, 25);
    return L;
  },
  sweater(b) {
    const L = torsoBase(b, 40);
    crewNeck(L);
    span(L, 24, 22, 27, 'T|>!');
    cuffs(L, b, 40, 'T|>!');
    cuffs(L, b, 39);
    for (let x = b.tl; x <= trOf(b); x += 2) block(L, 42, 43, x, x, 'T|>');
    span(L, 41, b.tl, trOf(b), 'T|>!');
    return L;
  },
  hoodie(b) {
    const L = torsoBase(b, 40);
    const tr = trOf(b);
    // capuz atrás do pescoço
    sym(L, 23, 21, 22, 'T');
    crewNeck(L);
    cut(L, 24, 22, 27);
    cut(L, 25, 23, 26);
    sym(L, 24, 21, 22, 'T|>!');
    cuffs(L, b, 40, 'T|>!');
    cuffs(L, b, 39);
    // cordões e bolso canguru
    block(L, 26, 31, 23, 23, 'W|!');
    block(L, 26, 31, 26, 26, 'W|!');
    L.set(23, 32, 'M|!');
    L.set(26, 32, 'M|!');
    span(L, 36, b.tl + 2, tr - 2, 'K|!~');
    block(L, 37, 41, b.tl + 2, b.tl + 2, 'K|!~');
    block(L, 37, 41, tr - 2, tr - 2, 'K|!~');
    span(L, 41, b.tl, tr, 'T|>!');
    return L;
  },
  shirt(b) {
    const L = torsoBase(b, 40);
    vNeck(L);
    cuffs(L, b, 40, 'W|!');
    // gola, botões
    stamp(L, 21, 24, ['WW....WW', '.WW..WW.'], { W: 'W|!' });
    L.set(23, 26, 'W|!');
    L.set(26, 26, 'W|!');
    for (let y = 27; y <= 42; y += 3) sym(L, y, 24, 24, 'W|!');
    return L;
  },
  blazer(b) {
    const L = torsoBase(b, 40);
    const tr = trOf(b);
    cuffs(L, b, 40, 'W|!');
    // camisa por baixo, em V, e lapelas
    for (let y = 24; y <= 36; y += 1) {
      const half = Math.max(0, 5 - Math.floor((y - 24) / 2.5));
      span(L, y, 24 - half, 25 + half, 'W|!');
    }
    for (let y = 24; y <= 36; y += 1) {
      const half = Math.max(0, 5 - Math.floor((y - 24) / 2.5));
      L.set(23 - half, y, 'T|>!');
      L.set(26 + half, y, 'T|>!');
    }
    block(L, 37, 43, 24, 25, 'T|>!');
    L.set(24, 38, 'K|!');
    L.set(25, 38, 'K|!');
    sym(L, 39, b.tl + 2, b.tl + 4, 'K|!~');
    span(L, 43, b.tl, tr, 'T|>');
    return L;
  },
  leather_jacket(b) {
    const L = torsoBase(b, 40);
    const tr = trOf(b);
    crewNeck(L);
    cut(L, 24, 22, 27);
    cut(L, 25, 23, 26);
    sym(L, 24, 20, 22, 'T|<!');
    sym(L, 25, 21, 22, 'T|>!');
    sym(L, 26, 22, 22, 'T|>!');
    block(L, 26, 43, 24, 24, '#cbd5e1|!'); // zíper
    block(L, 26, 43, 25, 25, 'K|!');
    sym(L, 25, b.tl, b.tl + 2, 'T|<!'); // brilho no ombro
    cuffs(L, b, 40, 'K|!~');
    span(L, 43, b.tl, tr, 'T|>!');
    sym(L, 33, b.tl + 2, b.tl + 4, 'K|!~');
    return L;
  },
};

// ---------- roupa de baixo ----------

const legs = (L, b, y0, y1, token = 'B', extra = 0) => block(L, y0, y1, b.tl - extra, b.tl + b.lw - 1 + extra, token, true);

const BOTTOMS = {
  jeans(b) {
    const L = new Layer();
    block(L, HIP_Y0, LEG_Y0 - 1, b.tl, trOf(b), 'B');
    legs(L, b, LEG_Y0, LEG_Y1);
    span(L, HIP_Y0, b.tl, trOf(b), 'B|>!');
    sym(L, HIP_Y0 + 1, b.tl + 2, b.tl + 4, 'K|!~'); // bolso
    legs(L, b, 74, 75, 'B|>');
    block(L, 58, 60, b.tl + 1, b.tl + b.lw - 2, 'B|<!', true); // desbotado no joelho
    return L;
  },
  trousers(b) {
    const L = new Layer();
    block(L, HIP_Y0, LEG_Y0 - 1, b.tl, trOf(b), 'B');
    legs(L, b, LEG_Y0, LEG_Y1);
    span(L, HIP_Y0, b.tl, trOf(b), 'K|!');
    sym(L, HIP_Y0, 24, 24, '#e5e7eb|!');
    block(L, LEG_Y0 + 1, LEG_Y1 - 1, b.tl + Math.floor(b.lw / 2), b.tl + Math.floor(b.lw / 2), 'B|<!', true); // vinco
    return L;
  },
  joggers(b) {
    const L = new Layer();
    block(L, HIP_Y0, LEG_Y0 - 1, b.tl, trOf(b), 'B');
    legs(L, b, LEG_Y0, LEG_Y1);
    span(L, HIP_Y0, b.tl, trOf(b), 'B|>!');
    block(L, HIP_Y0 + 1, HIP_Y0 + 3, 24, 24, 'W|!');
    block(L, HIP_Y0 + 1, HIP_Y0 + 3, 25, 25, 'W|!');
    legs(L, b, 73, 75, 'B|>!');
    block(L, LEG_Y0, 70, b.tl, b.tl, 'W|!~', true); // listra lateral
    return L;
  },
  shorts(b) {
    const L = new Layer();
    block(L, HIP_Y0, LEG_Y0 - 1, b.tl, trOf(b), 'B');
    legs(L, b, LEG_Y0, 59, 'B', 0);
    span(L, HIP_Y0, b.tl, trOf(b), 'B|>!');
    legs(L, b, 58, 59, 'B|>');
    return L;
  },
  skirt(b) {
    const L = new Layer();
    for (let y = HIP_Y0; y <= 60; y += 1) {
      const grow = Math.max(0, Math.floor((y - 47) / 4));
      sym(L, y, b.tl - grow, 24, 'B');
    }
    span(L, HIP_Y0, b.tl, trOf(b), 'B|>!');
    for (let x = b.tl - 3; x <= 24; x += 3) block(L, 52, 59, x, x, 'B|>!~', false);
    for (let x = MX - 24; x <= trOf(b) + 3; x += 3) block(L, 52, 59, x, x, 'B|>!~', false);
    sym(L, 59, b.tl - 3, 24, 'B|>');
    sym(L, 60, b.tl - 3, 24, 'B|>');
    return L;
  },
};

// ---------- calçados ----------

const foot = (L, b, y0, y1, token) => block(L, y0, y1, b.tl - 1, b.tl + b.lw - 1, token, true);
const SHOES = {
  sneakers(b) {
    const L = new Layer();
    foot(L, b, 76, 79, '#f1f5f9');
    foot(L, b, 80, 80, '#334155|!');
    block(L, 78, 78, b.tl, b.tl + b.lw - 1, '#8b5cf6|!', true);
    return L;
  },
  boots(b) {
    const L = new Layer();
    block(L, 68, 75, b.tl, b.tl + b.lw - 1, '#7c4a21', true);
    span(L, 68, b.tl, b.tl + b.lw - 1, '#4a2c12|!');
    span(L, 68, MX - (b.tl + b.lw - 1), MX - b.tl, '#4a2c12|!');
    foot(L, b, 76, 79, '#7c4a21');
    foot(L, b, 80, 80, 'K|!');
    return L;
  },
  dress_shoes(b) {
    const L = new Layer();
    foot(L, b, 77, 79, '#1f1b24');
    foot(L, b, 80, 80, '#0b0710|!');
    sym(L, 77, b.tl + 1, b.tl + 1, '#6b7280|!~');
    return L;
  },
};

// ---------- cabelo ----------

const shortTop = (L) => {
  sym(L, 2, 20, 24, 'H');
  sym(L, 3, 18, 24, 'H');
  sym(L, 4, 17, 24, 'H');
  sym(L, 5, 16, 24, 'H');
  sym(L, 6, 16, 24, 'H');
  sym(L, 7, 16, 24, 'H');
  // franja em pontas
  span(L, 8, 16, 19, 'H');
  span(L, 8, 23, 24, 'H');
  span(L, 8, 29, 31, 'H');
  sym(L, 8, 16, 17, 'H');
  span(L, 9, 17, 17, 'H');
  span(L, 9, 31, 32, 'H');
  block(L, 8, 11, 16, 16, 'H', true);
};

const HAIRS = {
  buzz: () => {
    const back = new Layer();
    const front = new Layer();
    sym(front, 3, 19, 24, 'H');
    sym(front, 4, 17, 24, 'H');
    sym(front, 5, 16, 24, 'H');
    sym(front, 6, 16, 17, 'H');
    sym(front, 7, 16, 16, 'H');
    span(front, 6, 20, 29, 'H|!~');
    return { back, front };
  },
  short: () => {
    const front = new Layer();
    shortTop(front);
    return { back: new Layer(), front };
  },
  curly: () => {
    const back = new Layer();
    const front = new Layer();
    block(back, 7, 14, 14, 15, 'H', true);
    sym(front, 0, 21, 23, 'H');
    sym(front, 1, 18, 24, 'H');
    sym(front, 2, 16, 24, 'H');
    block(front, 3, 8, 15, 24, 'H', true);
    sym(front, 9, 15, 17, 'H');
    sym(front, 9, 21, 22, 'H');
    block(front, 10, 12, 15, 16, 'H', true);
    // cachos: pontos de sombra
    for (const [x, y] of [[19, 3], [23, 4], [17, 6], [21, 7], [20, 1]]) {
      front.set(x, y, 'H|>!');
      front.set(MX - x, y, 'H|<!');
    }
    return { back, front };
  },
  afro: () => {
    const back = new Layer();
    const front = new Layer();
    ellipse(back, 24.5, 9, 14.5, 12, 'H');
    ellipse(front, 24.5, 8, 13, 9.5, 'H', (x, y) => y <= 7 || x <= 16 || x >= 33);
    for (const [x, y] of [[18, 2], [22, 1], [16, 5], [20, 4]]) {
      front.set(x, y, 'H|>!');
      front.set(MX - x, y, 'H|<!');
    }
    return { back, front };
  },
  long: () => {
    const back = new Layer();
    const front = new Layer();
    for (let y = 6; y <= 38; y += 1) sym(back, y, y > 30 ? 18 : 15, 24, 'H');
    shortTop(front);
    block(front, 12, 30, 16, 17, 'H', true);
    block(front, 31, 34, 16, 17, 'H|>', true);
    return { back, front };
  },
  bun: () => {
    const back = new Layer();
    const front = new Layer();
    ellipse(back, 24.5, -1, 4.6, 4, 'H');
    sym(back, 3, 22, 24, 'H');
    shortTop(front);
    return { back, front };
  },
  ponytail: () => {
    const back = new Layer();
    const front = new Layer();
    for (let y = 8; y <= 28; y += 1) span(back, y, 34, y > 22 ? 35 : 36, 'H');
    span(back, 7, 33, 35, 'H');
    span(back, 9, 34, 36, '#f43f5e|!'); // elástico
    shortTop(front);
    return { back, front };
  },
  mohawk: () => {
    const back = new Layer();
    const front = new Layer();
    sym(front, -2, 24, 24, 'H');
    sym(front, -1, 23, 24, 'H');
    block(front, 0, 6, 22, 24, 'H', true);
    block(front, 4, 7, 16, 17, 'H|!~', true);
    return { back, front };
  },
};

// ---------- barba ----------

const FACIAL_HAIR = {
  stubble() {
    const L = new Layer();
    for (let y = 18; y <= 21; y += 1) {
      const [x0, x1] = headSpan(y);
      for (let x = x0; x <= x1; x += 1) if ((x + 2 * y) % 3 === 0 && !(y === 18 && x >= 22 && x <= 27)) L.set(x, y, 'H|!~');
    }
    return L;
  },
  mustache() {
    const L = new Layer();
    sym(L, 17, 21, 24, 'H|!');
    sym(L, 18, 20, 21, 'H|!');
    return L;
  },
  goatee() {
    const L = new Layer();
    sym(L, 17, 21, 24, 'H|!');
    block(L, 19, 21, 22, 27, 'H|!');
    return L;
  },
  beard() {
    const L = new Layer();
    for (let y = 16; y <= 21; y += 1) {
      const [x0, x1] = headSpan(y);
      for (let x = x0; x <= x1; x += 1) {
        const inner = x >= 20 && x <= 29 && y <= 18;
        if (y >= 19 || !inner) if (y >= 19 || x <= 18 || x >= 31) L.set(x, y, 'H|!');
      }
    }
    sym(L, 17, 21, 24, 'H|!');
    sym(L, 18, 22, 22, 'H|!');
    for (let x = 19; x <= 30; x += 3) L.set(x, 20, 'H|>!');
    sym(L, 19, 23, 24, '#b4534b|!'); // boca por dentro da barba
    return L;
  },
};

// ---------- acessórios ----------

const ACCESSORIES = {
  glasses() {
    const L = new Layer();
    for (const x0 of [19, 27]) {
      span(L, 12, x0, x0 + 3, 'K|!');
      span(L, 16, x0, x0 + 3, 'K|!');
      block(L, 13, 15, x0, x0, 'K|!');
      block(L, 13, 15, x0 + 3, x0 + 3, 'K|!');
      block(L, 13, 15, x0 + 1, x0 + 2, 'W|!~');
    }
    // as pupilas aparecem por cima
    for (const x of [20, 29]) block(L, 13, 15, x, x, 'K|!');
    span(L, 13, 23, 26, 'K|!');
    sym(L, 13, 16, 18, 'K|!');
    return L;
  },
  sunglasses() {
    const L = new Layer();
    for (const x0 of [19, 27]) block(L, 12, 15, x0, x0 + 3, '#0f0a1a|!');
    span(L, 13, 23, 26, '#0f0a1a|!');
    sym(L, 13, 16, 18, '#0f0a1a|!');
    L.set(20, 12, 'W|!~');
    L.set(28, 12, 'W|!~');
    L.set(19, 13, 'W|!~');
    L.set(27, 13, 'W|!~');
    return L;
  },
  headphones() {
    const L = new Layer();
    span(L, 1, 19, 30, 'K|!');
    sym(L, 2, 17, 18, 'K|!');
    sym(L, 3, 15, 16, 'K|!');
    block(L, 4, 10, 14, 14, 'K|!', true);
    block(L, 11, 17, 13, 16, '#374151', true);
    block(L, 12, 16, 14, 14, 'M|!', true);
    for (let y = 11; y <= 17; y += 1) {
      L.set(13, y, '#1f2937|!');
      L.set(MX - 13, y, '#1f2937|!');
    }
    return L;
  },
  cap() {
    const L = new Layer();
    sym(L, 1, 20, 24, 'M');
    sym(L, 2, 18, 24, 'M');
    block(L, 3, 6, 15, 24, 'M', true);
    block(L, 7, 7, 14, 24, 'M|>!', true);
    sym(L, 8, 17, 24, 'M|>');
    L.set(24, 3, 'W|!');
    L.set(25, 3, 'W|!');
    sym(L, 1, 24, 24, 'M|<!');
    return L;
  },
  beanie() {
    const L = new Layer();
    sym(L, 0, 21, 24, 'M');
    sym(L, 1, 18, 24, 'M');
    block(L, 2, 5, 15, 24, 'M', true);
    block(L, 6, 8, 14, 24, 'M|>!', true);
    for (let x = 14; x <= 35; x += 2) block(L, 6, 8, x, x, 'M|o!');
    block(L, -3, -1, 23, 26, 'W');
    return L;
  },
};

// ---------- insígnias ----------

const BADGES = {
  owl() {
    const L = new Layer();
    stamp(L, 22, 29, ['K....K', 'MMMMMM', 'WKMMKW', 'WKMMKW', 'MMYYMM', '.MMMM.'], {
      K: 'K|!',
      M: 'M',
      W: 'W|!',
      Y: '#f59e0b|!',
    });
    return L;
  },
  tier_insignia() {
    const L = new Layer();
    stamp(L, 22, 29, ['MMMMMM', 'MWWWWM', '.MWWM.', '.MMMM.', '..MM..'], { M: 'M', W: 'W|!' });
    return L;
  },
};

// ---------- gravação ----------

rmSync(ROOT, { recursive: true, force: true });
let count = 0;
function write(file, groups) {
  const target = join(ROOT, file);
  mkdirSync(dirname(target), { recursive: true });
  const body = Object.entries(groups)
    .map(([id, layer]) => {
      autoShade(layer);
      return `<g id="${id}">${rects(layer)}</g>`;
    })
    .join('');
  writeFileSync(target, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" shape-rendering="crispEdges">${body}</svg>\n`);
  count += 1;
}

for (const [bodyId, b] of Object.entries(BODIES)) {
  const body = bodyLayer(b);
  body.m = new Map(body.m); // o corpo já passou por autoShade dentro de bodyLayer
  write(`body/${bodyId}.svg`, { layer: body });
  for (const [id, draw] of Object.entries(TOPS)) write(`top/${id}_${bodyId}.svg`, { layer: draw(b) });
  for (const [id, draw] of Object.entries(BOTTOMS)) write(`bottom/${id}_${bodyId}.svg`, { layer: draw(b) });
  for (const [id, draw] of Object.entries(SHOES)) write(`shoes/${id}_${bodyId}.svg`, { layer: draw(b) });
}
for (const [id, draw] of Object.entries(HAIRS)) write(`hair/${id}.svg`, draw());
for (const [id, draw] of Object.entries(FACIAL_HAIR)) write(`facial_hair/${id}.svg`, { layer: draw() });
for (const [id, draw] of Object.entries(ACCESSORIES)) write(`accessory/${id}.svg`, { layer: draw() });
for (const [id, draw] of Object.entries(BADGES)) write(`badge/${id}.svg`, { layer: draw() });
console.log(`${count} camadas em ${ROOT}`);
