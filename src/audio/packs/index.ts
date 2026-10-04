import { COMMAND_PACK } from './command';
import type { SoundPack } from '../types';

/**
 * Pacotes disponíveis. Para adicionar sons próprios (gravados pela TYTO), crie um pacote com
 * `{ url: '/sounds/<pacote>/<nome>.ogg' }` em vez de uma receita e registre aqui.
 */
export const SOUND_PACKS: SoundPack[] = [COMMAND_PACK];

export const DEFAULT_PACK_ID = COMMAND_PACK.id;

export function getPack(id: string): SoundPack {
  return SOUND_PACKS.find((pack) => pack.id === id) ?? COMMAND_PACK;
}
