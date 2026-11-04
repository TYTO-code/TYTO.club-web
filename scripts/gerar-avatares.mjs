#!/usr/bin/env node
/**
 * Gera os SVGs das camadas do avatar em `public/avatar/v1/<slot>/<id>.svg`.
 *
 * Todas as camadas usam a mesma viewBox (0 0 512 512) e coordenadas globais, para empilhar com
 * `position: absolute`. Cada arquivo expõe um `<g id="layer">`, usado por `<use href="…#layer">`:
 * assim a cor da pele e do cabelo vem das variáveis CSS (`--avatar-skin`, `--avatar-hair`,
 * `--avatar-badge`) do elemento que monta o avatar, sem gerar imagem nova.
 *
 * Mudou um desenho? Rode `node scripts/gerar-avatares.mjs`. Mudou o desenho de um id existente de
 * forma incompatível? Suba a versão da pasta (v1 → v2) em `AVATAR_ASSET_VERSION`, para o cache
 * longo do navegador não servir o antigo.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'avatar', 'v1');
const SKIN = 'var(--avatar-skin,#d9a066)';
const HAIR = 'var(--avatar-hair,#5b3a29)';
const INK = '#1e1b2e';
const SHADE = 'fill="#000" opacity=".12"';

const face = (eyeY, mouth) => `
  <path d="M${200} ${eyeY - 30} q20 -12 40 0 M272 ${eyeY - 30} q20 -12 40 0" stroke="${HAIR}" stroke-width="8" fill="none" stroke-linecap="round"/>
  <ellipse cx="220" cy="${eyeY}" rx="10" ry="13" fill="${INK}"/>
  <ellipse cx="292" cy="${eyeY}" rx="10" ry="13" fill="${INK}"/>
  <circle cx="224" cy="${eyeY - 4}" r="3" fill="#fff"/>
  <circle cx="296" cy="${eyeY - 4}" r="3" fill="#fff"/>
  ${mouth}`;

const torso = `
  <path d="M222 268 h68 v92 h-68z" fill="${SKIN}"/>
  <path d="M222 296 h68 v18 q-34 20 -68 0z" ${SHADE}/>
  <path d="M86 512 C92 420 150 372 222 352 h68 C362 372 420 420 426 512Z" fill="${SKIN}"/>`;

const layers = {
  base_body: {
    body_01: `${torso}
  <circle cx="160" cy="214" r="22" fill="${SKIN}"/><circle cx="352" cy="214" r="22" fill="${SKIN}"/>
  <ellipse cx="256" cy="200" rx="96" ry="104" fill="${SKIN}"/>
  <ellipse cx="200" cy="246" rx="14" ry="8" fill="#f43f5e" opacity=".18"/><ellipse cx="312" cy="246" rx="14" ry="8" fill="#f43f5e" opacity=".18"/>
  ${face(216, `<path d="M232 260 q24 18 48 0" stroke="#7a2e3a" stroke-width="7" fill="none" stroke-linecap="round"/>`)}`,
    body_02: `${torso}
  <circle cx="172" cy="214" r="20" fill="${SKIN}"/><circle cx="340" cy="214" r="20" fill="${SKIN}"/>
  <ellipse cx="256" cy="196" rx="86" ry="112" fill="${SKIN}"/>
  ${face(212, `<path d="M238 266 h36" stroke="#7a2e3a" stroke-width="7" fill="none" stroke-linecap="round"/>`)}`,
    body_03: `${torso}
  <circle cx="160" cy="214" r="22" fill="${SKIN}"/><circle cx="352" cy="214" r="22" fill="${SKIN}"/>
  <path d="M164 150 Q164 96 256 96 Q348 96 348 150 V228 Q348 302 256 308 Q164 302 164 228Z" fill="${SKIN}"/>
  <path d="M190 280 Q256 330 322 280 Q300 304 256 308 Q212 304 190 280Z" ${SHADE}/>
  ${face(214, `<path d="M234 262 q26 10 46 -6" stroke="#7a2e3a" stroke-width="7" fill="none" stroke-linecap="round"/>`)}`,
  },
  hair_style: {
    short: `<path d="M158 204 C148 108 200 82 256 82 C318 82 366 110 354 204 C344 164 324 142 304 132 C272 152 220 152 188 136 C174 152 164 176 158 204Z" fill="${HAIR}"/>`,
    curly: [
      [168, 176, 30], [176, 136, 32], [204, 108, 36], [244, 92, 38], [288, 94, 38], [326, 112, 36],
      [344, 146, 32], [350, 182, 28], [222, 134, 28], [270, 130, 30], [312, 140, 26],
    ].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${HAIR}"/>`).join(''),
    long: `<path d="M154 214 C138 108 200 78 256 78 C316 78 374 108 358 214 L372 384 C352 396 330 390 318 372 L330 222 C320 172 300 146 256 140 C212 146 192 172 182 222 L194 372 C182 390 160 396 140 384Z" fill="${HAIR}"/>`,
    bun: `<circle cx="256" cy="72" r="42" fill="${HAIR}"/>
  <path d="M158 204 C148 108 200 88 256 88 C318 88 366 110 354 204 C344 160 314 128 256 126 C198 128 168 160 158 204Z" fill="${HAIR}"/>`,
    mohawk: `<path d="M172 190 C168 140 200 110 230 104 L230 150 C206 156 186 170 172 190Z M340 190 C344 140 312 110 282 104 L282 150 C306 156 326 170 340 190Z" fill="${HAIR}" opacity=".35"/>
  <path d="M228 156 L222 30 L246 58 L256 18 L266 58 L290 30 L284 156 Q256 146 228 156Z" fill="${HAIR}"/>`,
  },
  outfit: {
    tunic: `<path d="M86 512 C92 420 150 372 222 352 L256 404 L290 352 C362 372 420 420 426 512Z" fill="#7c5a3c"/>
  <path d="M222 352 L256 404 L290 352" stroke="#4a3322" stroke-width="8" fill="none"/>
  <path d="M120 470 H392" stroke="#4a3322" stroke-width="10" opacity=".6"/>`,
    hoodie: `<path d="M86 512 C92 420 150 372 222 352 h68 C362 372 420 420 426 512Z" fill="#334155"/>
  <path d="M174 362 C196 324 316 324 338 362 C312 392 200 392 174 362Z" fill="#475569"/>
  <path d="M236 380 v60 M276 380 v60" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/>
  <rect x="196" y="456" width="120" height="56" rx="14" fill="#1e293b"/>`,
    armor_leather: `<path d="M86 512 C92 420 150 372 222 352 h68 C362 372 420 420 426 512Z" fill="#8b5a2b"/>
  <ellipse cx="146" cy="414" rx="66" ry="40" fill="#a0522d" stroke="#5c3a1a" stroke-width="6"/>
  <ellipse cx="366" cy="414" rx="66" ry="40" fill="#a0522d" stroke="#5c3a1a" stroke-width="6"/>
  <path d="M196 370 L320 512 M316 370 L192 512" stroke="#5c3a1a" stroke-width="12"/>
  <circle cx="256" cy="440" r="12" fill="#d4a373"/>`,
    coat_wizard: `<path d="M86 512 C92 420 150 372 222 352 L256 420 L290 352 C362 372 420 420 426 512Z" fill="#4c1d95"/>
  <path d="M200 340 L256 420 L312 340 L330 360 L256 470 L182 360Z" fill="#6d28d9"/>
  <path d="M256 420 V512" stroke="#facc15" stroke-width="6"/>
  ${[[140, 460], [372, 450], [180, 410], [340, 400]].map(([x, y]) => `<path d="M${x} ${y - 12} l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#facc15"/>`).join('')}`,
    armor_plate: `<path d="M86 512 C92 420 150 372 222 352 h68 C362 372 420 420 426 512Z" fill="#9ca3af"/>
  <path d="M196 350 Q256 380 316 350 L322 372 Q256 404 190 372Z" fill="#6b7280"/>
  <path d="M84 440 C100 384 160 366 200 380 C186 408 150 430 84 440Z M428 440 C412 384 352 366 312 380 C326 408 362 430 428 440Z" fill="#d1d5db" stroke="#475569" stroke-width="6"/>
  <path d="M160 450 Q256 480 352 450 M150 490 Q256 520 362 490" stroke="#475569" stroke-width="6" fill="none"/>
  <path d="M256 400 V512" stroke="#475569" stroke-width="6"/>`,
    cloak_royal: `<path d="M86 512 C92 420 150 372 222 352 h68 C362 372 420 420 426 512Z" fill="#991b1b"/>
  <path d="M150 380 C190 350 322 350 362 380 C340 410 172 410 150 380Z" fill="#f8fafc"/>
  ${[[190, 380], [226, 392], [262, 394], [298, 390], [332, 380]].map(([x, y]) => `<path d="M${x} ${y - 6} v10" stroke="#111" stroke-width="5" stroke-linecap="round"/>`).join('')}
  <circle cx="256" cy="420" r="16" fill="#facc15" stroke="#a16207" stroke-width="5"/>
  <path d="M256 436 V512" stroke="#7f1d1d" stroke-width="8"/>`,
  },
  accessory: {
    glasses: `<g fill="#bae6fd" fill-opacity=".25" stroke="#111827" stroke-width="7"><circle cx="220" cy="214" r="27"/><circle cx="292" cy="214" r="27"/></g>
  <path d="M247 212 q9 -8 18 0 M193 208 L166 200 M319 208 L346 200" stroke="#111827" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    headband: `<path d="M158 158 Q256 120 354 158 L350 184 Q256 148 162 184Z" fill="#dc2626"/>
  <path d="M350 168 L392 150 L384 186Z M352 176 L398 196 L370 208Z" fill="#b91c1c"/>`,
    visor: `<rect x="166" y="192" width="180" height="44" rx="22" fill="#22d3ee" fill-opacity=".85" stroke="#0e7490" stroke-width="6"/>
  <path d="M184 206 H262" stroke="#ecfeff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
    laurel: (() => {
      const leaves = [];
      for (let i = 0; i < 6; i += 1) {
        const t = (i / 5) * 0.9 + 0.15;
        const ang = Math.PI * (1 - t * 0.5);
        for (const side of [-1, 1]) {
          const a = side < 0 ? ang : Math.PI - ang;
          const x = 256 + Math.cos(a) * 104;
          const y = 186 - Math.sin(a) * 92;
          const rot = (a * 180) / Math.PI * -1 + 90 * side;
          leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="22" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#eab308" stroke="#a16207" stroke-width="3"/>`);
        }
      }
      return leaves.join('');
    })(),
    crown: `<path d="M190 116 L198 44 L230 82 L256 32 L282 82 L314 44 L322 116Z" fill="#facc15" stroke="#a16207" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="256" cy="96" r="10" fill="#e11d48"/><circle cx="216" cy="102" r="7" fill="#22d3ee"/><circle cx="296" cy="102" r="7" fill="#22d3ee"/>`,
  },
  badge: {
    owl: `<circle cx="408" cy="440" r="48" fill="#0f172a" stroke="var(--avatar-badge,#a78bfa)" stroke-width="6"/>
  <path d="M378 410 L388 392 L396 412Z M438 410 L428 392 L420 412Z" fill="var(--avatar-badge,#a78bfa)"/>
  <circle cx="392" cy="436" r="14" fill="#f8fafc"/><circle cx="424" cy="436" r="14" fill="#f8fafc"/>
  <circle cx="392" cy="436" r="6" fill="${INK}"/><circle cx="424" cy="436" r="6" fill="${INK}"/>
  <path d="M402 452 L414 452 L408 464Z" fill="#f59e0b"/>`,
    tier_insignia: `<path d="M408 388 L452 404 V444 C452 470 432 488 408 498 C384 488 364 470 364 444 V404Z" fill="#0f172a" stroke="var(--avatar-badge,#a78bfa)" stroke-width="6"/>
  <path d="M384 420 L408 408 L432 420 M384 436 L408 424 L432 436" stroke="var(--avatar-badge,#a78bfa)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
};

let count = 0;
for (const [slot, items] of Object.entries(layers)) {
  for (const [id, body] of Object.entries(items)) {
    const file = join(ROOT, slot, `${id}.svg`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g id="layer">${body.replace(/\s*\n\s*/g, '')}</g></svg>\n`);
    count += 1;
  }
}
console.log(`${count} camadas em ${ROOT}`);
