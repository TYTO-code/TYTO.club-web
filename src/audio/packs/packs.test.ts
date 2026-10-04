import { describe, expect, it } from 'vitest';
import { SOUND_PACKS, getPack } from './index';
import { SOUND_LABELS, SOUND_NAMES } from '../types';

describe('pacotes de sons', () => {
  it('todo pacote define todos os eventos de som', () => {
    for (const pack of SOUND_PACKS) {
      for (const name of SOUND_NAMES) {
        expect(pack.sounds[name], `${pack.id}.${name}`).toBeDefined();
      }
    }
  });

  it('todo evento tem rótulo para a tela de Configurações', () => {
    for (const name of SOUND_NAMES) {
      expect(SOUND_LABELS[name].label.length).toBeGreaterThan(0);
    }
  });

  it('id de pacote desconhecido cai no pacote padrão', () => {
    expect(getPack('nao-existe').id).toBe(SOUND_PACKS[0].id);
  });
});
