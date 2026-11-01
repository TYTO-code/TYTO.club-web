import { SOUND_NAMES, type SoundName } from './types';

/** Sons "de interface": os que disparam o tempo todo e o usuário pode querer silenciar à parte. */
export const INTERFACE_SOUNDS: SoundName[] = ['hover', 'click', 'open', 'close', 'type'];

export interface PlayPreferences {
  enabled: boolean;
  interfaceSounds: boolean;
  /** Eventos que o usuário silenciou um a um (valem mesmo com os sons ligados). */
  mutedSounds: SoundName[];
}

/** O som toca? Interruptor geral, grupo de interface e silêncio individual — todos precisam deixar. */
export function isSoundAllowed(prefs: PlayPreferences, name: SoundName): boolean {
  if (!prefs.enabled) return false;
  if (prefs.mutedSounds.includes(name)) return false;
  if (!prefs.interfaceSounds && INTERFACE_SOUNDS.includes(name)) return false;
  return true;
}

/** Lê a lista salva: só nomes de som conhecidos, sem repetição (preferência antiga ou corrompida não quebra). */
export function parseMutedSounds(raw: unknown): SoundName[] {
  if (!Array.isArray(raw)) return [];
  return SOUND_NAMES.filter((name) => raw.includes(name));
}

/** Silencia ou volta a tocar um som, devolvendo a lista nova (a ordem segue `SOUND_NAMES`). */
export function toggleMutedSound(muted: SoundName[], name: SoundName): SoundName[] {
  const next = new Set(muted);
  if (!next.delete(name)) next.add(name);
  return SOUND_NAMES.filter((item) => next.has(item));
}
