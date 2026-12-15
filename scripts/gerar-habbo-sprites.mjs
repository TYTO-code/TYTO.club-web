#!/usr/bin/env node
/**
 * Gera os sprites do avatar estilo Habbo (módulo `src/modules/habbo`) em
 * `public/habbo/v2/<vista>/<tipo>_<peça>.svg`.
 *
 * v2: proporção e acabamento próximos do Habbo — vista 3/4 isométrica (olhando para baixo e para a
 * direita), cabeça larga (≈ 1/3 da altura), corpo longo e fino, contorno preto de 1 pixel e sombra
 * chapada à direita. O desenho é nosso (nada de sprite da Sulake), feito por código em grade 32 × 58.
 *
 * Por enquanto só a vista 3/4 está desenhada; ela é gravada nas cinco pastas de vista (`f`, `fq`, `s`,
 * `bq`, `b`) para a API e o componente seguirem iguais. As outras direções (costas, lado) vêm depois.
 *
 * Tipos de peça (como no Habbo): hd cabeça/pele, hr cabelo, ha chapéu, ch camisa, lg calça, sh sapato.
 * Cores: variáveis CSS por tipo (`--habbo-hd`…), preenchidas no navegador com o hex da paleta da API.
 *
 * Mudou um desenho? `node scripts/gerar-habbo-sprites.mjs`. Mudou de forma incompatível uma peça que
 * já existe? Suba a versão aqui e em `HABBO_ASSET_VERSION` (`src/modules/habbo/sprites.ts`).
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 'v2';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'habbo', VERSION);
const W = 32;
const H = 58;
/** Sem pescoço: o corpo sobe 2 pixels e a cabeça encosta nele (como no Habbo). */
const BODY_UP = 2;
const VIEWS = ['f', 'fq', 's', 'bq', 'b'];

const FILL = {
  HD: 'var(--habbo-hd,#f6d5b5)',
  HR: 'var(--habbo-hr,#6b3a22)',
  HA: 'var(--habbo-ha,#7c3aed)',
  CH: 'var(--habbo-ch,#9ca3af)',
  LG: 'var(--habbo-lg,#9ca3af)',
  SH: 'var(--habbo-sh,#4b4b50)',
  K: '#14101a',
  EYE: '#4a2f1a',
  W: '#f8fafc',
  LIP: '#b4534b',
};
const SHADE = ['#14101a', 0.22];

class Layer {
  constructor() {
    this.m = new Map();
  }
  set(x, y, t) {
    if (x >= 0 && x < W && y >= 0 && y < H) this.m.set(`${x},${y}`, t);
  }
  del(x, y) {
    this.m.delete(`${x},${y}`);
  }
  has(x, y) {
    return this.m.has(`${x},${y}`);
  }
  shifted(dy) {
    const out = new Layer();
    for (const [k, t] of this.m) {
      const [x, y] = k.split(',').map(Number);
      out.set(x, y + dy, t);
    }
    return out;
  }
  merge(o) {
    for (const [k, t] of o.m) this.m.set(k, t);
    return this;
  }
}
const rect = (L, x0, y0, x1, y1, t) => {
  for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) L.set(x, y, t);
};
const ellipse = (L, cx, cy, rx, ry, t, ymax = H) => {
  for (let y = 0; y < H; y += 1) {
    if (y > ymax) continue;
    for (let x = 0; x < W; x += 1) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) L.set(x, y, t);
    }
  }
};

/** Contorno preto em volta da peça e uma coluna de sombra chapada junto da borda direita. */
function finish(L) {
  const out = new Layer();
  for (const [key, t] of L.m) {
    const [x, y] = key.split(',').map(Number);
    const free = (dx, dy) => !L.has(x + dx, y + dy);
    if (free(-1, 0) || free(1, 0) || free(0, -1) || free(0, 1)) out.set(x, y, 'K|!');
    else out.set(x, y, free(2, 0) && !t.includes('!') ? `${t}|s` : t);
  }
  return out;
}

function svgRects(L) {
  const out = [];
  const rows = new Map();
  for (const [key, token] of L.m) {
    const [x, y] = key.split(',').map(Number);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push([x, token]);
  }
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const cells = rows.get(y).sort((a, b) => a[0] - b[0]);
    let i = 0;
    while (i < cells.length) {
      let j = i;
      while (j + 1 < cells.length && cells[j + 1][0] === cells[j][0] + 1 && cells[j + 1][1] === cells[i][1]) j += 1;
      const [base, flags = ''] = cells[i][1].split('|');
      const attrs = `x="${cells[i][0]}" y="${y}" width="${j - i + 1}" height="1"`;
      out.push(`<rect ${attrs} fill="${FILL[base] ?? base}"/>`);
      if (flags.includes('s')) out.push(`<rect ${attrs} fill="${SHADE[0]}" fill-opacity="${SHADE[1]}"/>`);
      i = j + 1;
    }
  }
  return out.join('');
}

// ---------- geometria (vista 3/4, olhando para a direita) ----------
const HEAD = { cx: 16, cy: 12, rx: 11, ry: 9.5 };
const TORSO = { x0: 9, x1: 22, y0: 24, y1: 40 };
const ARM_L = { x0: 6, x1: 8, y0: 25, y1: 40 };
const ARM_R = { x0: 23, x1: 25, y0: 25, y1: 38 };
const LEG_L = { x0: 10, x1: 14, y0: 41, y1: 54 };
const LEG_R = { x0: 16, x1: 20, y0: 41, y1: 54 };

function headShape(L, part) {
  if (part === 2) {
    rect(L, 6, 3, 26, 21, 'HD');
    for (const [x, y] of [[6, 3], [26, 3], [6, 21], [26, 21], [7, 3], [25, 3], [6, 4], [26, 4], [7, 21], [25, 21], [6, 20], [26, 20]]) L.del(x, y);
  } else {
    ellipse(L, HEAD.cx, HEAD.cy, HEAD.rx, HEAD.ry, 'HD');
  }
}

function hdLayer(part) {
  const head = new Layer();
  headShape(head, part);
  const body = new Layer();
  rect(body, TORSO.x0, TORSO.y0, TORSO.x1, TORSO.y1, 'HD');
  for (const a of [ARM_L, ARM_R]) rect(body, a.x0, a.y0, a.x1, a.y1 + 2, 'HD');
  for (const l of [LEG_L, LEG_R]) rect(body, l.x0, l.y0, l.x1, l.y1, 'HD');
  const bodyL = finish(body);
  rect(bodyL, 10, 38, 21, 41, '#6b7280|!'); // cueca
  const L = bodyL.shifted(-BODY_UP).merge(finish(head));
  // rosto: olhos castanhos, boca, orelha
  for (const x of [9, 15]) {
    rect(L, x, 12, x + 1, 13, 'EYE|!');
    L.set(x, 11, 'K|!');
    L.set(x + 1, 11, 'K|!');
  }
  rect(L, 10, 17, 13, 17, 'LIP|!');
  rect(L, 13, 14, 14, 15, '#d9a98a|!'); // nariz
  rect(L, 25, 11, 26, 15, '#c9a283|!');
  return L;
}

// ---------- hr / ha ----------
function hairBase(extra = 0) {
  const L = new Layer();
  ellipse(L, HEAD.cx, HEAD.cy - 0.5, HEAD.rx + 0.8 + extra, HEAD.ry + 0.8 + extra, 'HR', 8 + Math.floor(extra));
  // costeletas
  rect(L, 5, 8, 7, 14, 'HR');
  rect(L, 25, 8, 27, 14, 'HR');
  return L;
}
function hrLayers(part) {
  const back = new Layer();
  const front = new Layer();
  if (part === 1) {
    front.merge(hairBase());
  } else if (part === 2) {
    front.merge(hairBase());
    rect(back, 5, 9, 27, 28, 'HR');
  } else if (part === 3) {
    front.merge(hairBase(1.5));
    for (const [x, y] of [[8, 2], [14, 0], [20, 1], [25, 3]]) rect(front, x, y, x + 2, y + 1, 'HR');
  } else if (part === 4) {
    front.merge(hairBase());
    for (const x of [7, 11, 15, 19, 23]) rect(front, x, 0, x + 1, 3, 'HR');
    for (const x of [9, 13, 17, 21]) rect(front, x, 1, x + 1, 2, 'HR');
  } else if (part === 5) {
    rect(front, 14, 0, 18, 9, 'HR');
    rect(front, 5, 8, 7, 14, 'HR');
    rect(front, 25, 8, 27, 14, 'HR');
  }
  return { back: finish(back), front: finish(front) };
}
function haLayer(part) {
  const L = new Layer();
  if (part === 1) {
    ellipse(L, HEAD.cx, HEAD.cy - 1, HEAD.rx + 1, HEAD.ry + 1, 'HA', 6);
    rect(L, 4, 7, 30, 9, 'HA');
  } else {
    ellipse(L, HEAD.cx, HEAD.cy - 1, HEAD.rx + 1, HEAD.ry + 1.5, 'HA', 8);
    rect(L, 5, 8, 27, 10, 'HA');
  }
  return finish(L);
}

// ---------- ch / lg / sh ----------
function chLayer(part) {
  const sleeveEnd = part === 1 ? 30 : 36;
  const torso = new Layer();
  rect(torso, TORSO.x0, TORSO.y0, TORSO.x1, part === 3 ? 41 : 40, 'CH');
  const sl = new Layer();
  rect(sl, ARM_L.x0 - 1, ARM_L.y0, ARM_L.x1, sleeveEnd, 'CH');
  const sr = new Layer();
  rect(sr, ARM_R.x0, ARM_R.y0, ARM_R.x1 + 1, sleeveEnd, 'CH');
  const L = finish(sl).merge(finish(sr)).merge(finish(torso));
  if (part === 2) {
    rect(L, 12, 32, 19, 36, 'K|!'); // bolso canguru
    rect(L, 13, 33, 18, 35, 'CH|s');
  }
  if (part === 3) {
    rect(L, 15, 26, 15, 41, 'K|!'); // zíper
  }
  return L.shifted(-BODY_UP);
}
function lgLayer(part) {
  const L = new Layer();
  if (part === 3) {
    const sk = new Layer();
    rect(sk, 9, 40, 22, 48, 'LG');
    return finish(sk).shifted(-BODY_UP);
  }
  const end = part === 2 ? 48 : 54;
  const a = new Layer();
  rect(a, LEG_L.x0, 40, LEG_L.x1, end, 'LG');
  const b = new Layer();
  rect(b, LEG_R.x0, 40, LEG_R.x1, end, 'LG');
  const hip = new Layer();
  rect(hip, 9, 40, 22, 42, 'LG');
  return finish(a).merge(finish(b)).merge(finish(hip)).shifted(-BODY_UP);
}
function shLayer(part) {
  const top = part === 2 ? 51 : 55;
  const l = new Layer();
  rect(l, 8, top, 15, 58, 'SH');
  const r = new Layer();
  rect(r, 15, top, 23, 58, 'SH');
  const L = finish(l).merge(finish(r));
  if (part === 1) rect(L, 9, 58, 22, 58, '#e5e7eb|!');
  return L.shifted(-BODY_UP);
}

// ---------- gravação ----------
function write(name, groups) {
  const body = Object.entries(groups)
    .map(([g, L]) => `<g id="${g}">${svgRects(L)}</g>`)
    .join('');
  for (const view of VIEWS) {
    const dir = join(ROOT, view);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${body}</svg>\n`);
  }
}

rmSync(ROOT, { recursive: true, force: true });
let count = 0;
for (let p = 1; p <= 2; p += 1) write(`hd_${p}`, { layer: hdLayer(p) }), (count += 1);
for (let p = 1; p <= 5; p += 1) {
  const { back, front } = hrLayers(p);
  write(`hr_${p}`, { back, front });
  count += 1;
}
for (let p = 1; p <= 2; p += 1) write(`ha_${p}`, { layer: haLayer(p) }), (count += 1);
for (let p = 1; p <= 3; p += 1) write(`ch_${p}`, { layer: chLayer(p) }), (count += 1);
for (let p = 1; p <= 3; p += 1) write(`lg_${p}`, { layer: lgLayer(p) }), (count += 1);
for (let p = 1; p <= 2; p += 1) write(`sh_${p}`, { layer: shLayer(p) }), (count += 1);
console.log(`${count * VIEWS.length} sprites em ${ROOT}`);
