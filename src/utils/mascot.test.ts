import { describe, expect, it } from 'vitest';
import { MASCOT_MANIFEST } from '../data/mascotManifest';
import {
  DEFAULT_MASCOT_CONFIG,
  MASCOT_ACTIONS,
  MASCOT_PARTS,
  MASCOT_POSES,
  MASCOT_SLOTS,
  mascotFiles,
  mascotFileUrl,
  mascotKey,
  mascotParts,
  mascotPoseClip,
  memberInitials,
  normalizeMascotConfig,
} from './mascot';

// Vite lista os arquivos de public/ sem `node:fs` (o tsconfig do app não tem tipos do Node).
const PUBLIC_FILES = new Set(
  Object.keys(import.meta.glob('/public/mascot/**/*.glb')).map((path) => path.replace(/^\/public/, '')),
);

describe('mascote', () => {
  it('todo item do catálogo existe no arquivo 3D certo, com o tipo de nó certo', () => {
    for (const [slot, parts] of Object.entries(MASCOT_PARTS)) {
      for (const [id, part] of Object.entries(parts)) {
        const file = MASCOT_MANIFEST[part.file];
        const pool: readonly string[] = ['head', 'torso', 'legs'].includes(slot) ? file.skinned : file.attached;
        for (const node of part.nodes) expect(pool, `${slot}/${id}: ${node}`).toContain(node);
      }
    }
  });

  it('toda pose e ação tem animação no arquivo de animações', () => {
    for (const clip of [...Object.values(MASCOT_POSES), ...Object.values(MASCOT_ACTIONS), '2H_Melee_Idle']) {
      expect(MASCOT_MANIFEST.animations).toContain(clip);
    }
  });

  it('todo arquivo usado existe em public/', () => {
    for (const file of [...Object.keys(MASCOT_MANIFEST).filter((key) => key !== 'animations'), 'animations'] as const) {
      expect(PUBLIC_FILES.has(mascotFileUrl(file as 'animations')), file).toBe(true);
    }
  });

  it('o padrão monta corpo inteiro com um arquivo só', () => {
    const parts = mascotParts(DEFAULT_MASCOT_CONFIG);
    expect(parts.map((part) => part.slot)).toEqual(['torso', 'head', 'legs']);
    expect(mascotFiles(DEFAULT_MASCOT_CONFIG)).toEqual(['rogue']);
  });

  it('peças misturadas baixam só os arquivos necessários, o do tronco primeiro', () => {
    const config = { ...DEFAULT_MASCOT_CONFIG, torso: 'knight', head: 'mage', main_hand: 'mug' };
    expect(mascotFiles(config)).toEqual(['knight', 'mage', 'rogue', 'barbarian']);
  });

  it('pose em repouso com arma de duas mãos usa a guarda de duas mãos', () => {
    expect(mascotPoseClip({ ...DEFAULT_MASCOT_CONFIG, main_hand: 'sword_2h' })).toBe('2H_Melee_Idle');
    expect(mascotPoseClip({ ...DEFAULT_MASCOT_CONFIG, pose: 'cheer', main_hand: 'sword_2h' })).toBe('Cheer');
    expect(mascotPoseClip(DEFAULT_MASCOT_CONFIG)).toBe('Idle');
  });

  it('normaliza o JSON da API sem confiar nele', () => {
    expect(normalizeMascotConfig(null)).toBeNull();
    expect(normalizeMascotConfig('x')).toBeNull();
    const config = normalizeMascotConfig({ head: 'mage', legs: 'none', cape: 'inexistente', pose: 3 });
    expect(config?.head).toBe('mage');
    expect(config?.legs).toBe(DEFAULT_MASCOT_CONFIG.legs);
    expect(config?.cape).toBe('none');
    expect(Object.keys(config!)).toEqual([...MASCOT_SLOTS]);
    expect(normalizeMascotConfig({ main_hand: 'axe_2h', off_hand: 'shield_round' })?.off_hand).toBe('none');
  });

  it('chave estável por configuração', () => {
    expect(mascotKey(DEFAULT_MASCOT_CONFIG)).toBe(mascotKey({ ...DEFAULT_MASCOT_CONFIG }));
    expect(mascotKey(DEFAULT_MASCOT_CONFIG)).not.toBe(mascotKey({ ...DEFAULT_MASCOT_CONFIG, cape: 'rogue_cape' }));
  });

  it('iniciais', () => {
    expect(memberInitials('Ana Maria Souza')).toBe('AS');
    expect(memberInitials('tyto')).toBe('TY');
    expect(memberInitials(undefined)).toBe('TY');
  });
});
