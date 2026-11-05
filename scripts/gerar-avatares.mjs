#!/usr/bin/env node
/**
 * Gera os SVGs das camadas do avatar de corpo inteiro (uma pessoa, de frente) em
 * `public/avatar/v1/<camada>/<id>.svg`.
 *
 * Todas as camadas usam a mesma viewBox (0 0 400 800) e coordenadas globais, para empilhar
 * com `<use>` dentro de um único `<svg>` (ou com `position: absolute`). Cada arquivo expõe
 * `<g id="layer">`; o cabelo expõe `<g id="back">` (atrás do corpo) e `<g id="front">`.
 * As cores vêm de variáveis CSS do elemento que monta o avatar (`--avatar-skin`,
 * `--avatar-hair`, `--avatar-top`, `--avatar-bottom`, `--avatar-badge`): trocar cor não gera
 * arquivo nenhum.
 *
 * Roupa e sapato dependem do tipo de corpo, então saem em uma versão por corpo
 * (`top/hoodie_body_02.svg`). Cabelo, barba e acessórios só dependem da cabeça, que é igual
 * nos três corpos.
 *
 * Mudou um desenho? Rode `node scripts/gerar-avatares.mjs`. Mudou o desenho de um id existente
 * de forma incompatível? Suba a versão da pasta (v1 → v2) em `AVATAR_ASSET_VERSION`, para o
 * cache longo do navegador não servir o antigo.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'avatar', 'v1');
const SKIN = 'var(--avatar-skin,#d9a066)';
const HAIR = 'var(--avatar-hair,#3b2a20)';
const TOP = 'var(--avatar-top,#334155)';
const BOTTOM = 'var(--avatar-bottom,#1e3a8a)';
const BADGE = 'var(--avatar-badge,#a78bfa)';
const INK = '#1e1b2e';
const SHADE = 'fill="#000" opacity=".14"';
const LIGHT = 'fill="#fff" opacity=".12"';
const CX = 200;

/** Medidas de cada tipo de corpo (meia-largura dos ombros, cintura e quadril; espessura de braço e perna). */
const BODIES = {
  body_01: { sh: 70, wa: 52, hp: 58, arm: 24, leg: 32 },
  body_02: { sh: 80, wa: 62, hp: 66, arm: 28, leg: 36 },
  body_03: { sh: 94, wa: 80, hp: 76, arm: 33, leg: 42 },
};

const r = (n) => Math.round(n * 10) / 10;
const line = (points) => 'M' + points.map(([x, y]) => `${r(x)} ${r(y)}`).join(' L');
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function geometry(b) {
  const arm = (side) => {
    const shoulder = [CX + side * (b.sh - b.arm * 0.45), 246];
    const elbow = [CX + side * (b.sh + 4), 345];
    const wrist = [CX + side * (b.sh - 2), 436];
    return { shoulder, elbow, wrist, hand: [wrist[0], wrist[1] + 14] };
  };
  const leg = (side) => {
    const x = b.hp * 0.5;
    return { hip: [CX + side * x, 452], knee: [CX + side * x * 0.96, 606], ankle: [CX + side * x * 0.92, 744] };
  };
  const torso =
    `M${CX - b.sh} 240 C${CX - b.sh} 224 ${CX - b.sh + 16} 214 ${CX - 30} 212 L${CX + 30} 212 ` +
    `C${CX + b.sh - 16} 214 ${CX + b.sh} 224 ${CX + b.sh} 240 L${CX + b.wa} 368 L${CX + b.hp} 462 ` +
    `L${CX - b.hp} 462 L${CX - b.wa} 368 Z`;
  return { b, torso, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)] };
}

const stroke = (d, color, width, extra = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// ---------- corpo (pele + rosto) ----------

const HEAD = `
  <path d="M185 168 h30 v56 h-30z" fill="${SKIN}"/>
  <path d="M185 196 h30 v12 q-15 10 -30 0z" ${SHADE}/>
  <circle cx="150" cy="134" r="11" fill="${SKIN}"/><circle cx="250" cy="134" r="11" fill="${SKIN}"/>
  <ellipse cx="200" cy="126" rx="50" ry="60" fill="${SKIN}"/>
  <ellipse cx="174" cy="152" rx="9" ry="5" fill="#f43f5e" opacity=".12"/><ellipse cx="226" cy="152" rx="9" ry="5" fill="#f43f5e" opacity=".12"/>
  ${stroke('M173 111 q11 -6 22 0 M205 111 q11 -6 22 0', HAIR, 5)}
  <ellipse cx="184" cy="129" rx="5.5" ry="7" fill="${INK}"/><ellipse cx="216" cy="129" rx="5.5" ry="7" fill="${INK}"/>
  <circle cx="186" cy="126" r="1.8" fill="#fff"/><circle cx="218" cy="126" r="1.8" fill="#fff"/>
  ${stroke('M200 134 q-6 14 0 18', '#000', 3, 'opacity=".2"')}
  ${stroke('M188 166 q12 7 24 0', '#8a3b3b', 4)}`;

function bodyLayer(g) {
  const parts = [];
  for (const leg of g.legs) parts.push(stroke(line([leg.hip, leg.knee, leg.ankle]), SKIN, g.b.leg));
  parts.push(`<path d="${g.torso}" fill="${SKIN}"/>`);
  for (const arm of g.arms) {
    parts.push(stroke(line([arm.shoulder, arm.elbow, arm.wrist]), SKIN, g.b.arm));
    parts.push(`<circle cx="${r(arm.hand[0])}" cy="${r(arm.hand[1])}" r="${r(g.b.arm * 0.52)}" fill="${SKIN}"/>`);
  }
  parts.push(HEAD);
  return parts.join('');
}

// ---------- parte de cima ----------

function sleeves(g, length, color = TOP, extra = 0) {
  return g.arms
    .map((arm) => {
      const points = length === 'short' ? [arm.shoulder, lerp(arm.shoulder, arm.elbow, 0.55)] : [arm.shoulder, arm.elbow, lerp(arm.elbow, arm.wrist, 0.9)];
      return stroke(line(points), color, g.b.arm + 8 + extra);
    })
    .join('');
}

function cuffs(g) {
  return g.arms
    .map((arm) => {
      const end = lerp(arm.elbow, arm.wrist, 0.9);
      return stroke(line([lerp(arm.elbow, arm.wrist, 0.8), end]), '#000', g.b.arm + 8, 'opacity=".18"');
    })
    .join('');
}

const hem = (g) => `<path d="M${CX - g.b.hp} 450 L${CX + g.b.hp} 450 L${CX + g.b.hp} 462 L${CX - g.b.hp} 462Z" ${SHADE}/>`;
const torsoFill = (g, color = TOP) => `<path d="${g.torso}" fill="${color}"/>`;

const TOPS = {
  tshirt: (g) => `${sleeves(g, 'short')}${torsoFill(g)}${stroke('M176 214 q24 16 48 0', '#000', 4, 'opacity=".18"')}`,
  tank_top: (g) =>
    `<path d="M${CX - g.b.wa - 6} 262 C${CX - 40} 250 ${CX - 30} 232 ${CX - 26} 214 L${CX - 14} 214 C${CX - 10} 240 ${CX + 10} 240 ${CX + 14} 214 L${CX + 26} 214 C${CX + 30} 232 ${CX + 40} 250 ${CX + g.b.wa + 6} 262 L${CX + g.b.wa} 368 L${CX + g.b.hp} 462 L${CX - g.b.hp} 462 L${CX - g.b.wa} 368Z" fill="${TOP}"/>`,
  sweater: (g) => `${sleeves(g, 'long')}${cuffs(g)}${torsoFill(g)}${hem(g)}${stroke('M174 214 q26 18 52 0', '#000', 6, 'opacity=".2"')}`,
  hoodie: (g) =>
    `${sleeves(g, 'long')}${cuffs(g)}${torsoFill(g)}${hem(g)}
  <path d="M146 226 C150 196 250 196 254 226 C236 244 164 244 146 226Z" fill="${TOP}"/><path d="M146 226 C150 196 250 196 254 226 C236 244 164 244 146 226Z" ${SHADE}/>
  ${stroke('M190 236 v46 M210 236 v46', '#f8fafc', 4)}
  <path d="M${CX - g.b.wa + 14} 380 h${2 * g.b.wa - 28} v44 h-${2 * g.b.wa - 28}z" ${SHADE}/>`,
  shirt: (g) =>
    `${sleeves(g, 'long')}${cuffs(g)}${torsoFill(g)}
  <path d="M182 210 L200 240 L218 210Z" fill="${SKIN}"/>
  <path d="M180 206 L200 238 L190 244 L172 214Z M220 206 L200 238 L210 244 L228 214Z" fill="${TOP}"/><path d="M180 206 L200 238 L190 244 L172 214Z M220 206 L200 238 L210 244 L228 214Z" ${LIGHT}/>
  ${stroke('M200 242 V456', '#000', 3, 'opacity=".2"')}
  ${[270, 310, 350, 390, 430].map((y) => `<circle cx="203" cy="${y}" r="3" fill="#f8fafc"/>`).join('')}`,
  blazer: (g) =>
    `${sleeves(g, 'long')}${cuffs(g)}${torsoFill(g)}
  <path d="M176 212 L224 212 L212 330 L200 340 L188 330Z" fill="#f8fafc"/>
  <path d="M196 220 L204 220 L208 300 L200 312 L192 300Z" fill="#7c3aed"/>
  <path d="M176 212 L200 330 L188 344 L${CX - g.b.sh + 18} 250Z M224 212 L200 330 L212 344 L${CX + g.b.sh - 18} 250Z" fill="${TOP}"/>
  <path d="M176 212 L200 330 L188 344 L${CX - g.b.sh + 18} 250Z M224 212 L200 330 L212 344 L${CX + g.b.sh - 18} 250Z" ${SHADE}/>
  <circle cx="200" cy="370" r="4" fill="#0f172a"/><circle cx="200" cy="404" r="4" fill="#0f172a"/>`,
  leather_jacket: (g) =>
    `${sleeves(g, 'long')}${cuffs(g)}${torsoFill(g)}<path d="${g.torso}" fill="#000" opacity=".35"/>${hem(g)}
  <path d="M182 210 L200 236 L218 210Z" fill="#f8fafc"/>
  <path d="M168 212 L198 252 L178 262 L${CX - g.b.sh + 20} 236Z M232 212 L202 252 L222 262 L${CX + g.b.sh - 20} 236Z" fill="${TOP}"/>
  ${stroke(`M206 250 L${CX + 14} 456`, '#d1d5db', 3)}
  ${stroke(`M${CX - g.b.wa + 18} 330 h26 M${CX + g.b.wa - 44} 330 h26`, '#d1d5db', 3)}`,
};

// ---------- parte de baixo ----------

function pantsLegs(g, until = 1, extra = 8) {
  return g.legs
    .map((leg) => {
      const points = until === 1 ? [leg.hip, leg.knee, leg.ankle] : [leg.hip, lerp(leg.hip, leg.knee, until)];
      return stroke(line(points), BOTTOM, g.b.leg + extra);
    })
    .join('');
}
const hips = (g, bottom = 486) => `<path d="M${CX - g.b.hp - 4} 438 L${CX + g.b.hp + 4} 438 L${CX + g.b.hp} ${bottom} L${CX} ${bottom + 10} L${CX - g.b.hp} ${bottom}Z" fill="${BOTTOM}"/>`;
const belt = (g) => `<path d="M${CX - g.b.hp - 4} 438 h${2 * g.b.hp + 8} v10 h-${2 * g.b.hp + 8}z" fill="#000" opacity=".3"/><rect x="192" y="437" width="16" height="12" rx="2" fill="#d4d4d8"/>`;

const BOTTOMS = {
  jeans: (g) =>
    `${pantsLegs(g)}${hips(g)}${belt(g)}${g.legs.map((leg) => stroke(line([lerp(leg.hip, leg.knee, 0.15), leg.knee, lerp(leg.knee, leg.ankle, 0.95)]), '#fff', 2, 'opacity=".25"')).join('')}`,
  trousers: (g) =>
    `${pantsLegs(g)}${hips(g)}${belt(g)}${g.legs.map((leg) => stroke(line([lerp(leg.hip, leg.knee, 0.1), leg.knee, leg.ankle]), '#000', 2, 'opacity=".22"')).join('')}`,
  joggers: (g) =>
    `${pantsLegs(g)}${hips(g)}<path d="M${CX - g.b.hp - 4} 438 h${2 * g.b.hp + 8} v12 h-${2 * g.b.hp + 8}z" fill="#000" opacity=".2"/>${stroke('M196 448 l-4 22 M204 448 l4 22', '#f8fafc', 3)}
  ${g.legs.map((leg) => stroke(line([lerp(leg.knee, leg.ankle, 0.86), leg.ankle]), '#000', g.b.leg + 8, 'opacity=".22"')).join('')}`,
  shorts: (g) => `${pantsLegs(g, 0.62, 12)}${hips(g)}${belt(g)}`,
  skirt: (g) => `<path d="M${CX - g.b.hp - 2} 438 L${CX + g.b.hp + 2} 438 L${CX + g.b.hp + 34} 600 Q${CX} 616 ${CX - g.b.hp - 34} 600Z" fill="${BOTTOM}"/>
  <path d="M${CX - g.b.hp - 2} 438 h${2 * g.b.hp + 4} v10 h-${2 * g.b.hp + 4}z" fill="#000" opacity=".25"/>
  ${stroke(`M${CX - 20} 452 L${CX - 30} 604 M${CX + 20} 452 L${CX + 30} 604`, '#000', 2, 'opacity=".15"')}`,
};

// ---------- sapatos ----------

function feet(g, draw) {
  return g.legs.map((leg, i) => draw(leg.ankle[0] + (i === 0 ? -6 : 6), leg.ankle[1], g.b.leg, i === 0 ? -1 : 1)).join('');
}

const SHOES = {
  sneakers: (g) =>
    feet(g, (x, y, w, s) => `<path d="M${r(x - w * 0.62)} ${y + 22} C${r(x - w * 0.62)} ${y - 4} ${r(x + w * 0.62)} ${y - 4} ${r(x + w * 0.62 + s * 8)} ${y + 22}Z" fill="#f8fafc"/>
  <rect x="${r(x - w * 0.64)}" y="${y + 18}" width="${r(w * 1.28 + 8)}" height="8" rx="4" fill="#cbd5e1" transform="translate(${s < 0 ? -8 : 0} 0)"/>
  ${stroke(`M${r(x - w * 0.3)} ${y + 8} h${r(w * 0.6)}`, '#7c3aed', 4)}`),
  boots: (g) =>
    feet(g, (x, y, w, s) => `<path d="M${r(x - w * 0.55)} ${y - 40} h${r(w * 1.1)} v40 C${r(x + w * 0.62 + s * 10)} ${y + 4} ${r(x + w * 0.62 + s * 10)} ${y + 24} ${r(x + w * 0.62 + s * 10)} ${y + 24} L${r(x - w * 0.62)} ${y + 24}Z" fill="#5b3a29"/>
  <rect x="${r(x - w * 0.66 + (s < 0 ? -10 : 0))}" y="${y + 20}" width="${r(w * 1.32 + 10)}" height="7" rx="3" fill="#2a1a10"/>`),
  dress_shoes: (g) =>
    feet(g, (x, y, w, s) => `<path d="M${r(x - w * 0.58)} ${y + 22} C${r(x - w * 0.58)} ${y - 2} ${r(x + w * 0.5)} ${y - 2} ${r(x + w * 0.62 + s * 12)} ${y + 22}Z" fill="#111827"/>
  <ellipse cx="${r(x + s * 4)}" cy="${y + 8}" rx="${r(w * 0.25)}" ry="3" fill="#fff" opacity=".35"/>`),
};

// ---------- cabelo (back = atrás do corpo, front = sobre a cabeça) ----------

const cap = `<path d="M150 126 C148 72 176 60 200 60 C226 60 252 72 250 126 C242 96 224 84 200 84 C176 84 158 96 150 126Z" fill="${HAIR}"/>`;
const HAIRS = {
  buzz: { front: `<path d="M151 124 C149 76 176 64 200 64 C226 64 251 76 249 124 C242 98 224 88 200 88 C176 88 158 98 151 124Z" fill="${HAIR}" opacity=".85"/>` },
  short: { front: `<path d="M148 132 C138 70 178 54 204 56 C238 56 264 80 252 132 C248 106 238 92 222 84 C202 98 174 96 160 90 C152 104 150 118 148 132Z" fill="${HAIR}"/>` },
  curly: {
    front: [[154, 116, 18], [160, 90, 20], [180, 70, 22], [204, 62, 22], [228, 70, 22], [244, 90, 20], [248, 116, 18], [192, 86, 16], [216, 86, 16]]
      .map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${HAIR}"/>`).join(''),
  },
  afro: {
    back: `<circle cx="200" cy="106" r="84" fill="${HAIR}"/>`,
    front: [[156, 96, 22], [178, 74, 22], [204, 68, 22], [228, 76, 22], [246, 98, 20]].map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${HAIR}"/>`).join(''),
  },
  long: {
    back: `<path d="M144 120 C138 58 176 48 200 48 C226 48 264 58 256 120 L268 300 C246 314 222 304 214 292 L204 196 L196 196 L186 292 C178 304 154 314 132 300Z" fill="${HAIR}"/>`,
    front: `<path d="M148 136 C140 70 178 54 202 54 C236 54 262 76 252 136 C246 104 232 88 206 84 C196 96 178 104 160 106 C154 116 150 126 148 136Z" fill="${HAIR}"/>`,
  },
  bun: { back: `<circle cx="200" cy="50" r="26" fill="${HAIR}"/>`, front: cap },
  ponytail: {
    back: `<path d="M232 76 C286 92 292 196 266 262 C252 238 250 176 232 128Z" fill="${HAIR}"/>`,
    front: cap,
  },
  mohawk: {
    front: `<path d="M152 120 C150 84 168 70 186 66 L186 92 C170 98 158 108 152 120Z M248 120 C250 84 232 70 214 66 L214 92 C230 98 242 108 248 120Z" fill="${HAIR}" opacity=".35"/>
  <path d="M186 96 L182 20 L196 40 L200 12 L204 40 L218 20 L214 96 Q200 88 186 96Z" fill="${HAIR}"/>`,
  },
};

// ---------- barba ----------

const MUSTACHE = `<path d="M182 160 C188 152 197 155 200 158 C203 155 212 152 218 160 C211 165 205 162 200 161 C195 162 189 165 182 160Z" fill="${HAIR}"/>`;
const FACIAL_HAIR = {
  stubble: `<path d="M154 138 C156 188 180 190 200 190 C220 190 244 188 246 138 C238 172 222 180 200 180 C178 180 162 172 154 138Z" fill="${HAIR}" opacity=".28"/>
  <path d="M184 158 C192 154 208 154 216 158 C208 162 192 162 184 158Z" fill="${HAIR}" opacity=".3"/>`,
  mustache: MUSTACHE,
  goatee: `${MUSTACHE}<path d="M188 174 C190 196 210 196 212 174 C206 180 194 180 188 174Z" fill="${HAIR}"/>`,
  beard: `<path d="M151 130 C150 194 180 214 200 214 C220 214 250 194 249 130 C244 152 236 162 228 168 C220 178 210 182 200 182 C190 182 180 178 172 168 C164 162 156 152 151 130Z" fill="${HAIR}"/>${MUSTACHE}`,
};

// ---------- acessórios ----------

const ACCESSORIES = {
  glasses: `<g fill="#bae6fd" fill-opacity=".2" stroke="#111827" stroke-width="3.5"><circle cx="184" cy="129" r="14"/><circle cx="216" cy="129" r="14"/></g>
  ${stroke('M198 128 q2 -4 4 0 M170 126 L152 122 M230 126 L248 122', '#111827', 3.5)}`,
  sunglasses: `<g fill="#0f172a" stroke="#111827" stroke-width="3"><rect x="166" y="118" width="32" height="22" rx="8"/><rect x="202" y="118" width="32" height="22" rx="8"/></g>
  ${stroke('M198 126 h4 M166 124 L152 120 M234 124 L248 120', '#111827', 3.5)}
  <path d="M172 124 l8 -3" stroke="#fff" stroke-width="2" opacity=".5"/>`,
  headphones: `${stroke('M146 132 C140 40 260 40 254 132', '#111827', 9)}
  <rect x="136" y="116" width="20" height="38" rx="9" fill="#111827"/><rect x="244" y="116" width="20" height="38" rx="9" fill="#111827"/>
  <rect x="140" y="122" width="10" height="26" rx="5" fill="#7c3aed"/><rect x="250" y="122" width="10" height="26" rx="5" fill="#7c3aed"/>`,
  cap: `<path d="M146 108 C146 52 254 52 254 108Z" fill="${TOP}"/><path d="M146 108 C146 52 254 52 254 108Z" ${LIGHT}/>
  <path d="M196 102 C232 96 270 100 288 112 C266 118 230 114 196 110Z" fill="${TOP}"/><path d="M196 102 C232 96 270 100 288 112 C266 118 230 114 196 110Z" ${SHADE}/>
  <circle cx="200" cy="56" r="5" fill="${TOP}"/>`,
  beanie: `<path d="M146 112 C146 48 254 48 254 112Z" fill="${TOP}"/>
  <rect x="142" y="98" width="116" height="20" rx="8" fill="${TOP}"/><rect x="142" y="98" width="116" height="20" rx="8" ${SHADE}/>
  <circle cx="200" cy="46" r="13" fill="${TOP}"/><circle cx="200" cy="46" r="13" ${LIGHT}/>`,
};

// ---------- insígnia (no peito, à direita de quem vê) ----------

const BADGES = {
  owl: `<circle cx="238" cy="292" r="15" fill="#0f172a" stroke="${BADGE}" stroke-width="3"/>
  <path d="M228 282 l3 -6 3 6Z M248 282 l-3 -6 -3 6Z" fill="${BADGE}"/>
  <circle cx="233" cy="290" r="4.5" fill="#f8fafc"/><circle cx="243" cy="290" r="4.5" fill="#f8fafc"/>
  <circle cx="233" cy="290" r="2" fill="${INK}"/><circle cx="243" cy="290" r="2" fill="${INK}"/>
  <path d="M236 296 h4 l-2 4Z" fill="#f59e0b"/>`,
  tier_insignia: `<path d="M238 274 L254 280 V294 C254 304 246 310 238 314 C230 310 222 304 222 294 V280Z" fill="#0f172a" stroke="${BADGE}" stroke-width="3"/>
  ${stroke('M229 288 L238 283 L247 288 M229 296 L238 291 L247 296', BADGE, 2.5)}`,
};

// ---------- gravação ----------

rmSync(ROOT, { recursive: true, force: true });
let count = 0;
function write(path, groups) {
  const file = join(ROOT, path);
  mkdirSync(dirname(file), { recursive: true });
  const body = Object.entries(groups)
    .filter(([, content]) => content)
    .map(([id, content]) => `<g id="${id}">${content.replace(/\s*\n\s*/g, '')}</g>`)
    .join('');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800">${body}</svg>\n`);
  count += 1;
}

for (const [bodyId, measures] of Object.entries(BODIES)) {
  const g = geometry(measures);
  write(`body/${bodyId}.svg`, { layer: bodyLayer(g) });
  for (const [id, draw] of Object.entries(TOPS)) write(`top/${id}_${bodyId}.svg`, { layer: draw(g) });
  for (const [id, draw] of Object.entries(BOTTOMS)) write(`bottom/${id}_${bodyId}.svg`, { layer: draw(g) });
  for (const [id, draw] of Object.entries(SHOES)) write(`shoes/${id}_${bodyId}.svg`, { layer: draw(g) });
}
for (const [id, parts] of Object.entries(HAIRS)) write(`hair/${id}.svg`, parts);
for (const [id, content] of Object.entries(FACIAL_HAIR)) write(`facial_hair/${id}.svg`, { layer: content });
for (const [id, content] of Object.entries(ACCESSORIES)) write(`accessory/${id}.svg`, { layer: content });
for (const [id, content] of Object.entries(BADGES)) write(`badge/${id}.svg`, { layer: content });
console.log(`${count} camadas em ${ROOT}`);
