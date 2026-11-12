#!/usr/bin/env node
/**
 * Gera os SVGs das camadas do avatar em estilo anime (uma pessoa de corpo inteiro, de frente) em
 * `public/avatar/v2/<camada>/<id>.svg`.
 *
 * Traço de anime: contorno escuro em todas as formas, olhos grandes com brilho, cabelo em mechas
 * pontudas com reflexo, e sombra "cel" (uma faixa chapada mais escura do lado oposto à luz, que
 * vem do alto à esquerda). Sem gradiente e sem `url(#…)`, porque as camadas são usadas por
 * `<use href="arquivo.svg#layer">` e referências internas a outro arquivo não funcionam em todo
 * navegador.
 *
 * Todas as camadas usam a mesma viewBox (0 0 400 800) e coordenadas globais. Cada arquivo expõe
 * `<g id="layer">`; o cabelo expõe `<g id="back">` (atrás do corpo) e `<g id="front">`. As cores
 * vêm de variáveis CSS (`--avatar-skin`, `--avatar-hair`, `--avatar-top`, `--avatar-bottom`,
 * `--avatar-badge`): trocar cor não gera arquivo nenhum.
 *
 * Roupa e calçado dependem do tipo de corpo e saem em uma versão por corpo
 * (`top/hoodie_body_02.svg`). Cabelo, barba e acessórios só dependem da cabeça, igual nos três.
 *
 * Mudou um desenho? Rode `node scripts/gerar-avatares.mjs`. Mudou o desenho de um id existente
 * de forma incompatível? Suba a versão da pasta (v2 → v3) aqui e em `AVATAR_ASSET_VERSION`
 * (`src/utils/avatar.ts`), para o cache longo do navegador não servir o antigo.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 'v2';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'avatar', VERSION);
const SKIN = 'var(--avatar-skin,#f1c9a5)';
const HAIR = 'var(--avatar-hair,#3b2a20)';
const TOP = 'var(--avatar-top,#1e293b)';
const BOTTOM = 'var(--avatar-bottom,#1e3a8a)';
const BADGE = 'var(--avatar-badge,#a78bfa)';
const LINE = '#2a1d2e';
const LW = 2.2;
/** Sombra cel: roxo escuro translúcido, que funciona sobre qualquer cor de pele, cabelo ou roupa. */
const SHADE = 'fill="#2e1065" fill-opacity=".24"';
const DEEP = 'fill="#1e0b3a" fill-opacity=".38"';
const SHINE = 'fill="#ffffff" fill-opacity=".28"';
const CX = 200;
/** A cabeça é desenhada em tamanho \"real\" e ampliada a partir do pescoço: proporção de anime (cabeça maior). */
const HEAD_T = 'translate(200 182) scale(1.16) translate(-200 -182)';
const onHead = (svg) => `<g transform="${HEAD_T}">${svg}</g>`;

/** Medidas por tipo de corpo: meia-largura de ombro, cintura e quadril; `k` escala braços e pernas. */
const BODIES = {
  body_01: { sh: 62, wa: 46, hp: 52, k: 0.88 },
  body_02: { sh: 70, wa: 54, hp: 58, k: 1 },
  body_03: { sh: 84, wa: 72, hp: 70, k: 1.2 },
};

// ---------- utilidades de desenho ----------

const r = (n) => Math.round(n * 10) / 10;
const pt = ([x, y]) => `${r(x)} ${r(y)}`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mirrorX = (x) => 2 * CX - x;
const ink = (extra = '') => `stroke="${LINE}" stroke-width="${LW}" stroke-linejoin="round" stroke-linecap="round" ${extra}`;
const path = (d, fill, extra = '') => `<path d="${d}"${fill ? ` fill="${fill}"` : ''} ${extra}/>`;
const outlined = (d, fill) => `<path d="${d}" fill="${fill}" ${ink()}/>`;
const line = (d, color = LINE, width = LW, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
/** Espelha um trecho desenhado do lado esquerdo para o direito. */
const mirrored = (svg) => `${svg}<g transform="translate(${2 * CX} 0) scale(-1 1)">${svg}</g>`;

function normals(points) {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  });
}

/** Contorno de um membro afinando: pontos do eixo e largura em cada ponto; pontas arredondadas. */
function limb(points, widths) {
  const n = normals(points);
  const left = points.map((p, i) => [p[0] + (n[i][0] * widths[i]) / 2, p[1] + (n[i][1] * widths[i]) / 2]);
  const right = points.map((p, i) => [p[0] - (n[i][0] * widths[i]) / 2, p[1] - (n[i][1] * widths[i]) / 2]);
  const last = points.length - 1;
  const dir = (i, j) => {
    const dx = points[j][0] - points[i][0];
    const dy = points[j][1] - points[i][1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  };
  const endDir = dir(last - 1, last);
  const startDir = dir(1, 0);
  const endCap = [points[last][0] + (endDir[0] * widths[last]) / 1.6, points[last][1] + (endDir[1] * widths[last]) / 1.6];
  const startCap = [points[0][0] + (startDir[0] * widths[0]) / 1.6, points[0][1] + (startDir[1] * widths[0]) / 1.6];
  return (
    `M${pt(left[0])} ` +
    left.slice(1).map((p) => `L${pt(p)}`).join(' ') +
    ` Q${pt(endCap)} ${pt(right[last])} ` +
    right.slice(0, -1).reverse().map((p) => `L${pt(p)}`).join(' ') +
    ` Q${pt(startCap)} ${pt(left[0])}Z`
  );
}

/** Faixa de sombra do lado direito (de quem vê) de um membro: luz do alto à esquerda. */
function limbShade(points, widths, from = 0.1, to = 0.5) {
  const n = normals(points).map(([x, y]) => (x >= 0 ? [x, y] : [-x, -y]));
  const outer = points.map((p, i) => [p[0] + n[i][0] * widths[i] * to, p[1] + n[i][1] * widths[i] * to]);
  const inner = points.map((p, i) => [p[0] + n[i][0] * widths[i] * from, p[1] + n[i][1] * widths[i] * from]);
  return `M${pt(outer[0])} ${outer.slice(1).map((p) => `L${pt(p)}`).join(' ')} ${inner.reverse().map((p) => `L${pt(p)}`).join(' ')}Z`;
}

// ---------- geometria do corpo ----------

function geometry(b) {
  const arm = (side) => ({
    points: [
      [CX + side * (b.sh - 10 * b.k), 204],
      [CX + side * (b.sh + 2 * b.k), 262],
      [CX + side * (b.sh + 6 * b.k), 318],
      [CX + side * (b.sh + 3 * b.k), 366],
      [CX + side * (b.sh - 1 * b.k), 408],
    ],
    widths: [27, 24, 21, 18, 15].map((w) => w * b.k),
  });
  const leg = (side) => ({
    points: [
      [CX + side * b.hp * 0.5, 414],
      [CX + side * b.hp * 0.5, 500],
      [CX + side * b.hp * 0.46, 590],
      [CX + side * b.hp * 0.44, 668],
      [CX + side * b.hp * 0.42, 740],
    ],
    widths: [44, 36, 28, 25, 18].map((w) => w * b.k),
  });
  const torso =
    `M${CX - b.sh + 8} 210 C${CX - b.sh + 6} 194 ${CX - 34} 186 ${CX - 14} 184 L${CX + 14} 184 ` +
    `C${CX + 34} 186 ${CX + b.sh - 6} 194 ${CX + b.sh - 8} 210 C${CX + b.sh - 8} 250 ${CX + b.wa + 6} 290 ${CX + b.wa} 330 ` +
    `C${CX + b.wa - 2} 360 ${CX + b.hp} 390 ${CX + b.hp} 424 L${CX - b.hp} 424 ` +
    `C${CX - b.hp} 390 ${CX - b.wa + 2} 360 ${CX - b.wa} 330 C${CX - b.wa - 6} 290 ${CX - b.sh + 8} 250 ${CX - b.sh + 8} 210Z`;
  const torsoShade =
    `M${CX + 18} 196 C${CX + 40} 204 ${CX + b.sh - 14} 206 ${CX + b.sh - 8} 214 C${CX + b.sh - 8} 250 ${CX + b.wa + 6} 290 ${CX + b.wa} 330 ` +
    `C${CX + b.wa - 2} 360 ${CX + b.hp} 390 ${CX + b.hp} 424 L${CX + b.hp * 0.45} 424 C${CX + b.wa * 0.6} 380 ${CX + b.wa * 0.7} 320 ${CX + b.sh * 0.55} 240 Z`;
  return { b, torso, torsoShade, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)] };
}

// ---------- corpo (pele, rosto) ----------

const HEAD_SHAPE = 'M154 104 C152 62 176 52 200 52 C224 52 248 62 246 104 C246 126 240 140 230 150 C220 158 210 164 200 164 C190 164 180 158 170 150 C160 140 154 126 154 104Z';

const EYE_LEFT = `
  <path d="M166 117 Q179 108 194 115 Q194 128 181 131 Q168 129 166 117Z" fill="#ffffff"/>
  <ellipse cx="181" cy="121" rx="7.6" ry="10" fill="#7a4a2a"/>
  <path d="M173.4 120 A7.6 10 0 0 1 188.6 120 Q181 116 173.4 120Z" fill="#3a1f12" fill-opacity=".85"/>
  <ellipse cx="181" cy="123" rx="5.4" ry="6.5" fill="#a86a3c" fill-opacity=".55"/>
  <ellipse cx="181" cy="121.5" rx="3.3" ry="5" fill="#160b07"/>
  <circle cx="177.6" cy="117" r="2.8" fill="#ffffff"/>
  <circle cx="184.6" cy="126" r="1.3" fill="#ffffff"/>
  ${line('M164 117 Q178 106 195 114', LINE, 3.6)}
  ${line('M164 117 l-4 -3.5', LINE, 2.4)}
  ${line('M171 131 Q181 134 190 129', LINE, 1.2, 'opacity=".55"')}`;

const FACE = `
  ${mirrored(EYE_LEFT)}
  ${mirrored(line('M167 101 Q180 95 193 99', HAIR, 2.8))}
  ${line('M201.5 132 q2 4 -2.5 6.5', LINE, 1.4, 'opacity=".55"')}
  ${line('M193 147 Q200 151.5 207 147', '#7a3340', 1.8)}
  ${mirrored('<ellipse cx="171" cy="137" rx="8" ry="3.4" fill="#ff5c86" fill-opacity=".2"/>')}`;

function bodyLayer(g) {
  const parts = [];
  for (const leg of g.legs) {
    const d = limb(leg.points, leg.widths);
    parts.push(outlined(d, SKIN), path(limbShade(leg.points, leg.widths), '', SHADE));
    const [ax, ay] = leg.points[leg.points.length - 1];
    const side = ax < CX ? -1 : 1;
    parts.push(outlined(`M${ax - 9} ${ay} C${ax - 11} ${ay + 18} ${ax + side * 12} ${ay + 26} ${ax + side * 16} ${ay + 22} C${ax + side * 18} ${ay + 14} ${ax + 10} ${ay + 6} ${ax + 9} ${ay}Z`, SKIN));
  }
  parts.push(outlined(g.torso, SKIN), path(g.torsoShade, '', SHADE));
  parts.push(line(`M${CX - 30} 238 Q${CX - 16} 250 ${CX - 4} 244 M${CX + 30} 238 Q${CX + 16} 250 ${CX + 4} 244`, LINE, 1.3, 'opacity=".35"'));
  for (const arm of g.arms) {
    parts.push(outlined(limb(arm.points, arm.widths), SKIN), path(limbShade(arm.points, arm.widths), '', SHADE));
    const [hx, hy] = arm.points[arm.points.length - 1];
    const side = hx < CX ? -1 : 1;
    const w = 9 * g.b.k;
    parts.push(
      outlined(`M${r(hx - w)} ${hy - 4} C${r(hx - w - 2)} ${hy + 18} ${r(hx - 4)} ${hy + 30} ${hx} ${hy + 30} C${r(hx + 4)} ${hy + 30} ${r(hx + w + 2)} ${hy + 18} ${r(hx + w)} ${hy - 4}Z`, SKIN),
      line(`M${r(hx - side * w * 0.9)} ${hy + 4} q${r(-side * 4)} 8 ${r(-side * 1)} 14`, LINE, 1.3, 'opacity=".6"'),
    );
  }
  // pescoço, orelhas e cabeça
  parts.push(outlined('M187 146 L186 190 Q200 196 214 190 L213 146Z', SKIN));
  parts.push(path('M187 150 L187 172 Q200 178 213 168 L213 150Z', '', DEEP));
  parts.push(
    onHead(
      mirrored(outlined('M156 106 C146 102 145 122 158 128Z', SKIN)) +
        outlined(HEAD_SHAPE, SKIN) +
        path('M246 104 C246 126 240 140 230 150 C220 158 210 164 200 164 C214 156 232 140 236 104Z', '', SHADE) +
        FACE,
    ),
  );
  return parts.join('');
}

// ---------- parte de cima ----------

function sleeve(g, arm, until, extra = 7) {
  const count = Math.max(2, Math.round(until * (arm.points.length - 1)) + 1);
  const points = arm.points.slice(0, count);
  const widths = arm.widths.slice(0, count).map((w) => w + extra * g.b.k);
  return outlined(limb(points, widths), TOP) + path(limbShade(points, widths, 0.05, 0.5), '', SHADE);
}
const sleeves = (g, until, extra) => g.arms.map((arm) => sleeve(g, arm, until, extra)).join('');
const torsoTop = (g, extra = '') => outlined(g.torso, TOP) + path(g.torsoShade, '', SHADE) + extra;
const folds = (g) =>
  line(`M${CX - g.b.wa + 8} 300 q10 14 6 30 M${CX + g.b.wa - 14} 352 q-8 12 -4 26 M${CX - 10} 396 q8 10 18 8`, LINE, 1.3, 'opacity=".45"');
const hemBand = (g, y = 412) => outlined(`M${CX - g.b.hp - 2} ${y} L${CX + g.b.hp + 2} ${y} L${CX + g.b.hp + 2} ${y + 14} L${CX - g.b.hp - 2} ${y + 14}Z`, TOP) + path(`M${CX} ${y} L${CX + g.b.hp + 2} ${y} L${CX + g.b.hp + 2} ${y + 14} L${CX} ${y + 14}Z`, '', SHADE);
const cuffsOf = (g) =>
  g.arms
    .map((arm) => {
      const [x, y] = arm.points[arm.points.length - 1];
      const w = arm.widths[arm.widths.length - 1] + 8 * g.b.k;
      return outlined(`M${r(x - w / 2)} ${y - 14} L${r(x + w / 2)} ${y - 14} L${r(x + w / 2 - 1)} ${y + 2} L${r(x - w / 2 + 1)} ${y + 2}Z`, TOP);
    })
    .join('');
const collarV = outlined('M184 184 L200 210 L216 184 Z', SKIN);

const TOPS = {
  tshirt: (g) => sleeves(g, 0.45) + torsoTop(g, `${outlined('M182 184 Q200 200 218 184 Q200 192 182 184Z', SKIN)}${line('M180 184 Q200 204 220 184', LINE, LW)}${folds(g)}`),
  tank_top: (g) =>
    outlined(
      `M${CX - g.b.wa - 4} 232 C${CX - 36} 222 ${CX - 30} 200 ${CX - 26} 186 L${CX - 15} 186 C${CX - 12} 212 ${CX + 12} 212 ${CX + 15} 186 L${CX + 26} 186 ` +
        `C${CX + 30} 200 ${CX + 36} 222 ${CX + g.b.wa + 4} 232 C${CX + g.b.wa + 6} 290 ${CX + g.b.wa} 330 ${CX + g.b.wa} 330 C${CX + g.b.wa - 2} 360 ${CX + g.b.hp} 390 ${CX + g.b.hp} 424 L${CX - g.b.hp} 424 C${CX - g.b.hp} 390 ${CX - g.b.wa + 2} 360 ${CX - g.b.wa} 330 C${CX - g.b.wa} 330 ${CX - g.b.wa - 6} 290 ${CX - g.b.wa - 4} 232Z`,
      TOP,
    ) + path(`M${CX + 14} 210 C${CX + 30} 218 ${CX + g.b.wa} 226 ${CX + g.b.wa + 4} 232 C${CX + g.b.wa + 6} 290 ${CX + g.b.wa} 330 ${CX + g.b.wa} 330 C${CX + g.b.wa - 2} 360 ${CX + g.b.hp} 390 ${CX + g.b.hp} 424 L${CX + g.b.hp * 0.45} 424 C${CX + g.b.wa * 0.6} 380 ${CX + g.b.wa * 0.6} 300 ${CX + 14} 210Z`, '', SHADE) + folds(g),
  sweater: (g) => sleeves(g, 1, 9) + cuffsOf(g) + torsoTop(g, `${outlined('M178 184 Q200 206 222 184 L218 180 Q200 196 182 180Z', TOP)}${line('M180 184 Q200 204 220 184', LINE, LW)}${folds(g)}`) + hemBand(g),
  hoodie: (g) =>
    sleeves(g, 1, 10) +
    cuffsOf(g) +
    torsoTop(g) +
    hemBand(g) +
    outlined('M150 210 C150 178 250 178 250 210 C236 232 164 232 150 210Z', TOP) +
    path('M200 186 C232 186 250 196 250 210 C240 224 220 230 200 230Z', '', SHADE) +
    line('M190 224 l-2 48 M210 224 l2 48', '#f8fafc', 2.6) +
    outlined(`M${CX - g.b.wa + 12} 344 L${CX + g.b.wa - 12} 344 L${CX + g.b.wa - 6} 392 L${CX - g.b.wa + 6} 392Z`, TOP) +
    path(`M${CX - g.b.wa + 12} 344 L${CX + g.b.wa - 12} 344 L${CX + g.b.wa - 6} 392 L${CX - g.b.wa + 6} 392Z`, '', SHADE),
  shirt: (g) =>
    sleeves(g, 0.75, 8) +
    g.arms.map((arm) => {
      const [x, y] = arm.points[3];
      const w = arm.widths[3] + 10 * g.b.k;
      return outlined(`M${r(x - w / 2)} ${y - 12} L${r(x + w / 2)} ${y - 12} L${r(x + w / 2)} ${y - 2} L${r(x - w / 2)} ${y - 2}Z`, TOP);
    }).join('') +
    torsoTop(g) +
    collarV +
    outlined('M180 180 L200 210 L190 220 L172 192Z', TOP) +
    outlined('M220 180 L200 210 L210 220 L228 192Z', TOP) +
    line('M200 210 V420', LINE, 1.4, 'opacity=".6"') +
    [246, 290, 334, 378].map((y) => `<circle cx="204" cy="${y}" r="2.4" fill="#f8fafc" ${ink('stroke-width="1"')}/>`).join('') +
    folds(g),
  blazer: (g) =>
    sleeves(g, 1, 10) +
    cuffsOf(g) +
    torsoTop(g) +
    outlined('M180 184 L220 184 L210 300 L200 310 L190 300Z', '#f8fafc') +
    outlined('M196 196 L204 196 L207 270 L200 280 L193 270Z', '#4c1d95') +
    outlined(`M178 182 L200 300 L188 316 L${CX - g.b.sh + 14} 226Z`, TOP) +
    outlined(`M222 182 L200 300 L212 316 L${CX + g.b.sh - 14} 226Z`, TOP) +
    path(`M222 182 L200 300 L212 316 L${CX + g.b.sh - 14} 226Z`, '', SHADE) +
    `<circle cx="200" cy="338" r="3.4" fill="#0f172a"/><circle cx="200" cy="372" r="3.4" fill="#0f172a"/>` +
    line(`M${CX - g.b.wa + 6} 336 h24`, LINE, 1.4, 'opacity=".55"'),
  leather_jacket: (g) =>
    sleeves(g, 1, 10) +
    cuffsOf(g) +
    torsoTop(g, path(g.torso, '#0b0614', 'fill-opacity=".35"')) +
    hemBand(g) +
    outlined('M184 184 L200 206 L216 184Z', '#f1f5f9') +
    outlined(`M166 186 L198 236 L180 248 L${CX - g.b.sh + 16} 214Z`, TOP) +
    outlined(`M234 186 L202 236 L220 248 L${CX + g.b.sh - 16} 214Z`, TOP) +
    path(`M${CX - g.b.sh + 30} 206 L170 196 L190 226Z M${CX + g.b.sh - 30} 206 L230 196 L210 226Z`, '', SHINE) +
    line(`M206 236 L${CX + 12} 424`, '#e2e8f0', 2.4) +
    line(`M${CX - g.b.wa + 14} 320 h22 M${CX + g.b.wa - 36} 320 h22`, '#e2e8f0', 2.2),
};

// ---------- parte de baixo ----------

function pantLeg(g, leg, until = 1, extra = 8) {
  const count = Math.max(2, Math.round(until * (leg.points.length - 1)) + 1);
  const points = leg.points.slice(0, count);
  const widths = leg.widths.slice(0, count).map((w) => w + extra * g.b.k);
  return outlined(limb(points, widths), BOTTOM) + path(limbShade(points, widths, 0.05, 0.5), '', SHADE);
}
const pantLegs = (g, until, extra) => g.legs.map((leg) => pantLeg(g, leg, until, extra)).join('');
const pelvis = (g, bottom = 458) =>
  outlined(`M${CX - g.b.hp - 3} 400 L${CX + g.b.hp + 3} 400 L${CX + g.b.hp + 4} ${bottom} L${CX} ${bottom + 8} L${CX - g.b.hp - 4} ${bottom}Z`, BOTTOM) +
  path(`M${CX + 6} 400 L${CX + g.b.hp + 3} 400 L${CX + g.b.hp + 4} ${bottom} L${CX + 6} ${bottom + 6}Z`, '', SHADE);
const belt = (g) =>
  outlined(`M${CX - g.b.hp - 3} 400 h${2 * g.b.hp + 6} v11 h-${2 * g.b.hp + 6}Z`, '#1c1424') +
  `<rect x="193" y="399" width="14" height="13" rx="2" fill="#d4d4d8" ${ink('stroke-width="1.4"')}/>`;

const BOTTOMS = {
  jeans: (g) =>
    pantLegs(g, 1, 10) +
    pelvis(g) +
    belt(g) +
    g.legs.map((leg) => line(`M${pt(lerp(leg.points[0], leg.points[1], 0.4))} L${pt(leg.points[2])} L${pt(lerp(leg.points[3], leg.points[4], 0.8))}`, '#ffffff', 1.4, 'opacity=".28"')).join('') +
    line(`M${CX - g.b.hp + 8} 420 q12 10 26 4 M${CX + g.b.hp - 8} 420 q-12 10 -26 4`, '#e0b85a', 1.4, 'opacity=".8"'),
  trousers: (g) =>
    pantLegs(g, 1, 9) +
    pelvis(g) +
    belt(g) +
    g.legs.map((leg) => line(`M${pt(lerp(leg.points[0], leg.points[1], 0.5))} L${pt(leg.points[4])}`, LINE, 1.2, 'opacity=".4"')).join(''),
  joggers: (g) =>
    pantLegs(g, 1, 12) +
    pelvis(g) +
    outlined(`M${CX - g.b.hp - 3} 400 h${2 * g.b.hp + 6} v13 h-${2 * g.b.hp + 6}Z`, BOTTOM) +
    line('M196 412 l-3 22 M204 412 l3 22', '#f8fafc', 2.2) +
    g.legs
      .map((leg) => {
        const [x, y] = leg.points[4];
        const w = leg.widths[4] + 12 * g.b.k;
        return outlined(`M${r(x - w / 2)} ${y - 14} L${r(x + w / 2)} ${y - 14} L${r(x + w / 2 - 2)} ${y + 2} L${r(x - w / 2 + 2)} ${y + 2}Z`, BOTTOM);
      })
      .join(''),
  shorts: (g) => pantLegs(g, 0.35, 16) + pelvis(g) + belt(g),
  skirt: (g) =>
    outlined(`M${CX - g.b.hp - 3} 400 L${CX + g.b.hp + 3} 400 L${CX + g.b.hp + 36} 568 Q${CX} 584 ${CX - g.b.hp - 36} 568Z`, BOTTOM) +
    path(`M${CX + 10} 400 L${CX + g.b.hp + 3} 400 L${CX + g.b.hp + 36} 568 Q${CX + 30} 580 ${CX + 22} 578Z`, '', SHADE) +
    line(`M${CX - 22} 414 L${CX - 34} 572 M${CX + 22} 414 L${CX + 34} 572`, LINE, 1.3, 'opacity=".45"') +
    outlined(`M${CX - g.b.hp - 3} 400 h${2 * g.b.hp + 6} v11 h-${2 * g.b.hp + 6}Z`, BOTTOM),
};

// ---------- calçados ----------

/** Desenha o pé direito (de quem vê) em torno do tornozelo e espelha para o esquerdo: de frente, ponta virada para fora. */
function feet(g, draw) {
  return g.legs
    .map((leg) => {
      const [x, y] = leg.points[leg.points.length - 1];
      const w = leg.widths[leg.widths.length - 1];
      const svg = draw(x, y, w);
      return x < CX ? `<g transform="translate(${r(2 * x)} 0) scale(-1 1)">${svg}</g>` : svg;
    })
    .join('');
}
const shoeShape = (x, y, w, top = -6, sole = 22) =>
  `M${r(x - w * 0.72)} ${y + top} L${r(x + w * 0.72)} ${y + top} C${r(x + w * 0.95)} ${y + top + 10} ${r(x + w * 1.2)} ${y + sole - 8} ${r(x + w * 1.12)} ${y + sole} ` +
  `L${r(x - w * 0.88)} ${y + sole} C${r(x - w * 1.0)} ${y + sole - 8} ${r(x - w * 0.9)} ${y + top + 8} ${r(x - w * 0.72)} ${y + top}Z`;
const soleShape = (x, y, w, at = 20, h = 7) => `M${r(x - w * 0.95)} ${y + at} L${r(x + w * 1.18)} ${y + at} Q${r(x + w * 1.24)} ${y + at + h / 2} ${r(x + w * 1.14)} ${y + at + h} L${r(x - w * 0.9)} ${y + at + h} Q${r(x - w * 1.02)} ${y + at + h / 2} ${r(x - w * 0.95)} ${y + at}Z`;

const SHOES = {
  sneakers: (g) =>
    feet(g, (x, y, w) =>
      outlined(shoeShape(x, y, w), '#f8fafc') +
      path(`M${r(x + w * 0.2)} ${y - 6} L${r(x + w * 0.72)} ${y - 6} C${r(x + w * 0.95)} ${y + 4} ${r(x + w * 1.2)} ${y + 14} ${r(x + w * 1.12)} ${y + 22} L${r(x + w * 0.4)} ${y + 22}Z`, '', SHADE) +
      outlined(soleShape(x, y, w), '#c4b5fd') +
      line(`M${r(x - w * 0.4)} ${y + 1} l${r(w * 0.8)} 0 M${r(x - w * 0.36)} ${y + 7} l${r(w * 0.72)} 0`, LINE, 1.3) +
      line(`M${r(x - w * 0.8)} ${y + 15} Q${r(x)} ${y + 10} ${r(x + w * 1.0)} ${y + 15}`, '#7c3aed', 1.8),
    ),
  boots: (g) =>
    feet(g, (x, y, w) =>
      outlined(`M${r(x - w * 0.82)} ${y - 46} L${r(x + w * 0.82)} ${y - 46} L${r(x + w * 0.8)} ${y} L${r(x - w * 0.8)} ${y}Z`, '#5b3a29') +
      path(`M${r(x + w * 0.1)} ${y - 46} L${r(x + w * 0.82)} ${y - 46} L${r(x + w * 0.8)} ${y} L${r(x + w * 0.1)} ${y}Z`, '', SHADE) +
      outlined(shoeShape(x, y, w, -4, 22), '#5b3a29') +
      path(`M${r(x + w * 0.2)} ${y - 4} L${r(x + w * 0.72)} ${y - 4} C${r(x + w * 0.95)} ${y + 6} ${r(x + w * 1.2)} ${y + 14} ${r(x + w * 1.12)} ${y + 22} L${r(x + w * 0.4)} ${y + 22}Z`, '', SHADE) +
      outlined(soleShape(x, y, w, 20, 8), '#24160e') +
      line(`M${r(x - w * 0.42)} ${y - 36} l${r(w * 0.84)} 0 M${r(x - w * 0.42)} ${y - 26} l${r(w * 0.84)} 0 M${r(x - w * 0.42)} ${y - 16} l${r(w * 0.84)} 0`, '#d6b38a', 1.4),
    ),
  dress_shoes: (g) =>
    feet(g, (x, y, w) =>
      outlined(shoeShape(x, y, w, -2, 20), '#141019') +
      outlined(soleShape(x, y, w, 19, 4), '#0a070d') +
      path(`M${r(x - w * 0.3)} ${y + 6} Q${r(x + w * 0.3)} ${y + 2} ${r(x + w * 0.8)} ${y + 10}`, '', 'fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"'),
    ),
};

// ---------- cabelo ----------

const FRINGE_SHADOW = 'M158 96 L166 112 L172 100 L182 114 L190 98 L200 116 L208 98 L218 114 L226 100 L234 112 L242 98 L244 120 L246 92 L156 92Z';
const crownShine = line('M170 66 Q184 58 198 58', '#ffffff', 3.2, 'opacity=".38"') + line('M206 58 Q218 58 228 64', '#ffffff', 2.4, 'opacity=".3"');

const HAIRS = {
  buzz: {
    front:
      outlined('M155 104 C152 66 174 50 200 50 C226 50 248 66 245 104 C238 84 222 74 200 74 C178 74 162 84 155 104Z', HAIR) +
      path('M200 50 C226 50 248 66 245 104 C238 84 222 74 200 74Z', '', SHADE) +
      path('M172 62 Q200 52 228 62 Q200 58 172 62Z', '', SHINE),
  },
  short: {
    back: outlined('M148 118 C140 74 164 42 200 42 C236 42 260 74 252 118 L246 140 L154 140Z', HAIR),
    front:
      path(FRINGE_SHADOW, '', SHADE) +
      outlined(
        'M150 126 C144 92 150 64 168 52 L164 38 L182 46 C192 38 210 38 220 44 L232 34 L234 50 C252 62 258 92 250 126 L246 104 L240 120 L234 98 L226 112 L218 92 L210 110 L202 90 L194 110 L186 92 L178 112 L170 96 L164 116 L158 100 L154 128Z',
        HAIR,
      ) +
      path('M220 44 L232 34 L234 50 C252 62 258 92 250 126 L246 104 L240 120 L234 98 L226 112 L218 92 C230 70 228 56 220 44Z', '', SHADE) +
      crownShine +
      line('M182 60 L190 86 M206 56 L208 82 M226 64 L222 86', LINE, 1.1, 'opacity=".5"'),
  },
  curly: {
    back: outlined('M144 124 C134 72 164 38 200 38 C236 38 266 72 256 124 C262 140 250 150 246 144 L154 144 C150 150 138 140 144 124Z', HAIR),
    front:
      path(FRINGE_SHADOW, '', SHADE) +
      outlined(
        'M148 128 C138 104 144 80 156 66 C150 52 168 40 180 46 C188 34 212 34 220 46 C232 40 250 52 244 66 C256 80 262 104 252 128 C254 112 246 102 240 104 C244 116 236 120 230 112 C232 98 222 92 216 98 C218 110 208 112 204 102 C202 92 192 92 190 102 C188 112 178 110 180 98 C174 92 164 98 168 112 C162 120 154 116 158 104 C152 102 146 112 148 128Z',
        HAIR,
      ) +
      path('M220 46 C232 40 250 52 244 66 C256 80 262 104 252 128 C254 112 246 102 240 104 C244 116 236 120 230 112 C232 98 222 92 216 98 C228 80 228 60 220 46Z', '', SHADE) +
      path('M170 58 Q178 50 186 56 Q178 54 170 58Z M196 48 Q204 42 212 48 Q204 46 196 48Z M222 58 Q230 52 236 60 Q228 56 222 58Z', '', SHINE),
  },
  afro: {
    back:
      outlined('M120 110 C112 40 160 14 200 14 C240 14 288 40 280 110 C290 150 262 176 240 160 L160 160 C138 176 110 150 120 110Z', HAIR) +
      path('M200 14 C240 14 288 40 280 110 C290 150 262 176 240 160 L224 160 C260 120 256 50 200 14Z', '', SHADE),
    front:
      path('M152 104 C148 48 252 48 248 104 C238 86 222 80 200 80 C178 80 162 86 152 104Z', HAIR) +
      line('M152 104 C162 86 178 80 200 80 C222 80 238 86 248 104', LINE, LW) +
      path('M200 50 C240 52 252 74 248 104 C242 92 232 84 222 82 C232 70 222 56 200 50Z', '', SHADE) +
      path('M150 50 Q176 28 206 30 Q174 36 156 58Z', '', SHINE),
  },
  long: {
    back:
      outlined('M146 112 C134 58 168 36 200 36 C232 36 266 58 254 112 L262 230 L270 312 L254 296 L248 318 L232 290 L222 306 L214 196 L186 196 L178 306 L168 290 L152 318 L146 296 L130 312 L138 230Z', HAIR) +
      path('M200 36 C232 36 266 58 254 112 L262 230 L270 312 L254 296 L248 318 L232 290 L222 306 L214 196 L206 196 C236 150 244 70 200 36Z', '', SHADE),
    front:
      path(FRINGE_SHADOW, '', SHADE) +
      outlined(
        'M150 126 C140 84 160 46 200 44 C240 46 260 84 250 126 L252 176 L240 150 L236 182 L230 122 L226 100 L218 112 L212 90 L204 110 L196 88 L188 108 L180 92 L174 112 L170 100 L164 182 L160 150 L148 176Z',
        HAIR,
      ) +
      path('M200 44 C240 46 260 84 250 126 L252 176 L240 150 L236 182 L230 122 L226 100 C236 80 226 56 200 44Z', '', SHADE) +
      crownShine,
  },
  bun: {
    back:
      outlined('M174 34 C174 6 226 6 226 34 C226 56 174 56 174 34Z', HAIR) +
      path('M200 10 C220 12 226 24 226 34 C226 50 214 56 200 56 C214 46 216 24 200 10Z', '', SHADE) +
      line('M184 26 q16 -10 32 4', LINE, 1.2, 'opacity=".5"'),
    front:
      path('M160 100 Q200 84 240 100 L240 110 Q200 96 160 110Z', '', DEEP) +
      outlined('M152 120 C146 76 168 50 200 50 C232 50 254 76 248 120 L244 136 L238 108 C230 86 214 80 200 80 C186 80 170 86 162 108 L156 136Z', HAIR) +
      path('M200 50 C232 50 254 76 248 120 L244 136 L238 108 C232 90 222 82 210 80 C226 70 220 56 200 50Z', '', SHADE) +
      line('M172 62 Q186 74 200 80 M228 62 Q214 74 200 80', LINE, 1.1, 'opacity=".5"') +
      path('M170 60 Q200 48 230 60 Q200 54 170 60Z', '', SHINE),
  },
  ponytail: {
    back:
      outlined('M236 70 C290 80 300 170 284 262 L274 244 L270 272 L258 236 C262 180 256 120 236 104Z', HAIR) +
      path('M262 84 C290 100 296 170 284 262 L274 244 C282 180 280 120 262 84Z', '', SHADE),
    front:
      path('M160 100 Q200 84 240 100 L240 110 Q200 96 160 110Z', '', DEEP) +
      outlined('M150 124 C144 78 168 50 200 50 C232 50 256 78 250 124 L244 112 L238 106 C230 86 214 80 200 80 C184 80 168 88 164 104 L170 120 L156 112Z', HAIR) +
      path('M200 50 C232 50 256 78 250 124 L244 112 L238 106 C232 90 222 82 210 80 C226 70 220 56 200 50Z', '', SHADE) +
      path('M170 60 Q200 48 230 60 Q200 54 170 60Z', '', SHINE),
  },
  mohawk: {
    front:
      path('M155 104 C152 66 174 52 186 50 L186 76 C170 80 160 90 155 104Z M245 104 C248 66 226 52 214 50 L214 76 C230 80 240 90 245 104Z', HAIR, 'fill-opacity=".38"') +
      outlined('M184 84 L176 34 L190 46 L194 12 L204 40 L216 18 L220 50 L232 40 L218 86 Q200 74 184 84Z', HAIR) +
      path('M204 40 L216 18 L220 50 L232 40 L218 86 Q210 80 204 78Z', '', SHADE) +
      path('M190 46 L194 22 L198 44Z', '', SHINE),
  },
};

// ---------- barba ----------

const MUSTACHE = path('M188 143 C192 139 197 139 200 141 C203 139 208 139 212 143 C207 142 204 143 200 144 C196 143 193 142 188 143Z', HAIR) + line('M189 143 C193 140 197 140 200 142 C203 140 207 140 211 143', LINE, 1, 'opacity=".6"');
const FACIAL_HAIR = {
  stubble: path('M156 116 C158 146 182 166 200 166 C218 166 242 146 244 116 C236 146 220 158 200 158 C180 158 164 146 156 116Z', HAIR, 'fill-opacity=".3"') + path('M188 141 Q200 137 212 141 Q200 144 188 141Z', HAIR, 'fill-opacity=".35"'),
  mustache: MUSTACHE,
  goatee: MUSTACHE + outlined('M192 152 C192 168 208 168 208 152 C204 158 196 158 192 152Z', HAIR),
  beard:
    outlined('M155 108 C154 150 178 176 200 176 C222 176 246 150 245 108 C240 132 232 144 224 150 C216 158 208 160 200 160 C192 160 184 158 176 150 C168 144 160 132 155 108Z', HAIR) +
    path('M245 108 C246 150 222 176 200 176 C214 166 234 146 236 120Z', '', SHADE) +
    MUSTACHE,
};

// ---------- acessórios ----------

const ACCESSORIES = {
  glasses:
    `<g fill="#bae6fd" fill-opacity=".18" stroke="${LINE}" stroke-width="2.6"><rect x="164" y="110" width="32" height="24" rx="9"/><rect x="204" y="110" width="32" height="24" rx="9"/></g>` +
    line('M196 120 q4 -4 8 0 M164 118 L154 114 M236 118 L246 114', LINE, 2.4) +
    path('M168 114 l10 0 l-8 10Z', '', SHINE),
  sunglasses:
    `<g fill="#0b0a12" stroke="${LINE}" stroke-width="2.4"><path d="M162 112 L198 112 L196 126 Q190 136 176 134 Q164 132 162 120Z"/><path d="M238 112 L202 112 L204 126 Q210 136 224 134 Q236 132 238 120Z"/></g>` +
    line('M198 114 h4 M162 114 L152 110 M238 114 L248 110', LINE, 2.6) +
    path('M168 116 L182 116 L170 128Z M208 116 L222 116 L210 128Z', '', 'fill="#a5b4fc" fill-opacity=".45"'),
  headphones:
    line('M150 116 C138 18 262 18 250 116', LINE, 10) +
    line('M150 116 C138 18 262 18 250 116', '#334155', 6) +
    outlined('M138 98 L158 98 Q162 120 158 140 L138 140 Q132 120 138 98Z', '#1e1b2e') +
    outlined('M262 98 L242 98 Q238 120 242 140 L262 140 Q268 120 262 98Z', '#1e1b2e') +
    path('M142 104 L152 104 L152 134 L142 134Z M258 104 L248 104 L248 134 L258 134Z', '#7c3aed'),
  cap:
    outlined('M148 98 C146 40 254 40 252 98Z', TOP) +
    path('M200 42 C232 42 254 60 252 98 L226 98 C232 70 222 50 200 42Z', '', SHADE) +
    outlined('M176 92 C210 84 262 88 282 102 C258 110 214 106 176 100Z', TOP) +
    path('M176 100 C214 106 258 110 282 102 C258 114 214 112 176 104Z', '', DEEP) +
    `<circle cx="200" cy="44" r="5" fill="${TOP}" ${ink()}/>` +
    path('M168 56 Q190 46 210 48 Q186 54 172 66Z', '', SHINE),
  beanie:
    outlined('M150 104 C146 34 254 34 250 104Z', TOP) +
    path('M200 36 C236 38 252 64 250 104 L228 104 C232 74 224 50 200 36Z', '', SHADE) +
    outlined('M144 90 L256 90 L258 112 L142 112Z', TOP) +
    path('M200 90 L256 90 L258 112 L200 112Z', '', SHADE) +
    line('M160 92 v18 M176 92 v18 M192 92 v18 M208 92 v18 M224 92 v18 M240 92 v18', LINE, 1.1, 'opacity=".45"') +
    `<circle cx="200" cy="32" r="13" fill="${TOP}" ${ink()}/>` +
    path('M190 26 Q198 20 206 24 Q198 24 192 30Z', '', SHINE),
};

// ---------- insígnia (no peito, à direita de quem vê) ----------

const BADGES = {
  owl:
    `<circle cx="232" cy="256" r="13" fill="#0f172a" stroke="${BADGE}" stroke-width="2.6"/>` +
    path('M223 247 l3 -6 3 6Z M241 247 l-3 -6 -3 6Z', BADGE) +
    `<circle cx="227.5" cy="254" r="4" fill="#f8fafc"/><circle cx="236.5" cy="254" r="4" fill="#f8fafc"/>` +
    `<circle cx="227.5" cy="254" r="1.8" fill="${LINE}"/><circle cx="236.5" cy="254" r="1.8" fill="${LINE}"/>` +
    path('M230 260 h4 l-2 3.5Z', '#f59e0b'),
  tier_insignia:
    `<path d="M232 240 L246 245 V258 C246 266 239 271 232 274 C225 271 218 266 218 258 V245Z" fill="#0f172a" stroke="${BADGE}" stroke-width="2.6"/>` +
    line('M224 252 L232 247.5 L240 252 M224 259 L232 254.5 L240 259', BADGE, 2.2),
};

// ---------- gravação ----------

rmSync(ROOT, { recursive: true, force: true });
let count = 0;
function write(file, groups) {
  const target = join(ROOT, file);
  mkdirSync(dirname(target), { recursive: true });
  const body = Object.entries(groups)
    .filter(([, content]) => content)
    .map(([id, content]) => `<g id="${id}">${content.replace(/\s*\n\s*/g, '')}</g>`)
    .join('');
  writeFileSync(target, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800">${body}</svg>\n`);
  count += 1;
}

for (const [bodyId, measures] of Object.entries(BODIES)) {
  const g = geometry(measures);
  write(`body/${bodyId}.svg`, { layer: bodyLayer(g) });
  for (const [id, draw] of Object.entries(TOPS)) write(`top/${id}_${bodyId}.svg`, { layer: draw(g) });
  for (const [id, draw] of Object.entries(BOTTOMS)) write(`bottom/${id}_${bodyId}.svg`, { layer: draw(g) });
  for (const [id, draw] of Object.entries(SHOES)) write(`shoes/${id}_${bodyId}.svg`, { layer: draw(g) });
}
for (const [id, parts] of Object.entries(HAIRS)) write(`hair/${id}.svg`, Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, onHead(v)])));
for (const [id, content] of Object.entries(FACIAL_HAIR)) write(`facial_hair/${id}.svg`, { layer: onHead(content) });
for (const [id, content] of Object.entries(ACCESSORIES)) write(`accessory/${id}.svg`, { layer: onHead(content) });
for (const [id, content] of Object.entries(BADGES)) write(`badge/${id}.svg`, { layer: content });
console.log(`${count} camadas em ${ROOT}`);
