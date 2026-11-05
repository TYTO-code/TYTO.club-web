#!/usr/bin/env node
/**
 * Gera os arquivos 3D do mascote em `public/mascot/v1/` a partir do kit CC0
 * "KayKit Adventurers Character Pack 1.0" (Kay Lousberg, https://kaylousberg.com).
 *
 *   git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 /tmp/kaykit
 *   node scripts/gerar-mascote.mjs /tmp/kaykit/addons/kaykit_character_pack_adventures/Characters/gltf
 *
 * Todos os personagens do kit usam o mesmo esqueleto ("Rig", 41 ossos), então peças de classes
 * diferentes (cabeça de um, corpo de outro) se encaixam no mesmo boneco. O script:
 *   - grava cada classe SEM animações (`<classe>.glb`: peças com pele + itens presos nos ossos);
 *   - grava as animações escolhidas uma vez só (`animations.glb`, só o esqueleto);
 *   - comprime com meshopt (o three.js decodifica no navegador, sem servidor);
 *   - gera `src/data/mascotManifest.ts` com os nós de cada arquivo, que os testes usam para
 *     conferir que todo item do catálogo existe de verdade.
 *
 * Mudou um arquivo de forma incompatível? Suba a versão da pasta (v1 → v2) em
 * `MASCOT_ASSET_VERSION` (src/utils/mascot.ts): o `.htaccess` deixa esta pasta em cache longo.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const SOURCE = process.argv[2];
if (!SOURCE) {
  console.error('uso: node scripts/gerar-mascote.mjs <pasta Characters/gltf do KayKit>');
  process.exit(1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'mascot', 'v1');
const CLASSES = { knight: 'Knight', mage: 'Mage', rogue: 'Rogue', rogue_hooded: 'Rogue_Hooded', barbarian: 'Barbarian' };

/** Animações que o site usa (e que um metaverso usaria primeiro). As outras ficam fora para pesar menos. */
const ANIMATIONS = [
  'Idle', 'Unarmed_Idle', 'Walking_A', 'Running_A', 'Cheer', 'Interact', 'Jump_Full_Short',
  'Sit_Floor_Idle', 'Spellcasting', '2H_Melee_Idle', 'Block', 'Use_Item',
];

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
mkdirSync(OUT, { recursive: true });

const manifest = {};

/** Apaga uma animação de verdade: canais e samplers primeiro, senão os dados ficam no arquivo. */
function dropAnimation(animation) {
  for (const channel of animation.listChannels()) channel.dispose();
  for (const sampler of animation.listSamplers()) sampler.dispose();
  animation.dispose();
}

async function finish(doc, file) {
  await doc.transform(prune(), dedup(), resample(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(join(OUT, file), doc);
}

for (const [id, name] of Object.entries(CLASSES)) {
  const doc = await io.read(join(SOURCE, `${name}.glb`));
  for (const animation of doc.getRoot().listAnimations()) dropAnimation(animation);
  const root = doc.getRoot();
  manifest[id] = {
    skinned: root.listNodes().filter((n) => n.getMesh() && n.getSkin()).map((n) => n.getName()).sort(),
    attached: root.listNodes().filter((n) => n.getMesh() && !n.getSkin()).map((n) => n.getName()).sort(),
  };
  await finish(doc, `${id}.glb`);
}

{
  const doc = await io.read(join(SOURCE, 'Knight.glb'));
  const root = doc.getRoot();
  for (const animation of root.listAnimations()) {
    if (!ANIMATIONS.includes(animation.getName())) dropAnimation(animation);
  }
  for (const node of root.listNodes()) {
    if (node.getMesh()) {
      node.getMesh().dispose();
      node.setMesh(null);
      node.setSkin(null);
    }
  }
  manifest.animations = root.listAnimations().map((a) => a.getName()).sort();
  await finish(doc, 'animations.glb');
}

writeFileSync(
  join(OUT, 'LICENSE.txt'),
  'KayKit Adventurers Character Pack 1.0, by Kay Lousberg (https://kaylousberg.com).\n' +
    'License: Creative Commons Zero (CC0) — http://creativecommons.org/publicdomain/zero/1.0/\n' +
    'Processed for TYTO.club by scripts/gerar-mascote.mjs (animations split, meshopt compression).\n',
);
writeFileSync(
  join(ROOT, 'src', 'data', 'mascotManifest.ts'),
  `// Gerado por scripts/gerar-mascote.mjs — não edite à mão.\n// Nós de cada arquivo em public/mascot/v1/ (peças com esqueleto e itens presos aos ossos).\n` +
    `export const MASCOT_MANIFEST = ${JSON.stringify(manifest, null, 2)} as const;\n`,
);
console.log('ok', OUT);
