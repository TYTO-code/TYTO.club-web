/**
 * Sons da interface. Cada evento tem um nome fixo; o que toca é decidido pelo "pacote de sons"
 * ativo (ver `packs/`). Trocar o pacote — por exemplo por sons gravados pela TYTO — não exige
 * mexer em nenhuma tela: elas só pedem `play('success')`.
 */
export type SoundName =
  | 'hover'
  | 'click'
  | 'open'
  | 'close'
  | 'success'
  | 'error'
  | 'warning'
  | 'notify'
  | 'scan'
  | 'powerup'
  | 'coin'
  | 'boot'
  | 'type';

export const SOUND_NAMES: SoundName[] = [
  'hover', 'click', 'open', 'close', 'success', 'error', 'warning', 'notify', 'scan', 'powerup', 'coin', 'boot', 'type',
];

/** Receita sintetizada: monta o grafo de áudio em `out` a partir do instante `t0`. Devolve a duração (s). */
export type SynthRecipe = (ctx: BaseAudioContext, out: AudioNode, t0: number) => number;

/** Som a partir de arquivo (`.ogg`/`.mp3` em `public/sounds/...`). Para os sons próprios, no futuro. */
export interface FileSound {
  url: string;
  /** Ganho relativo (0–1). */
  gain?: number;
}

export type SoundDefinition = SynthRecipe | FileSound;

export interface SoundPack {
  id: string;
  name: string;
  description: string;
  sounds: Record<SoundName, SoundDefinition>;
}

export const SOUND_LABELS: Record<SoundName, { label: string; description: string }> = {
  hover: { label: 'Hover', description: 'Ao passar o mouse em botões e links' },
  click: { label: 'Clique', description: 'Ao clicar em botões e links' },
  open: { label: 'Abrir', description: 'Ao abrir modais e painéis' },
  close: { label: 'Fechar', description: 'Ao fechar modais e painéis' },
  success: { label: 'Sucesso', description: 'Ação concluída' },
  error: { label: 'Erro', description: 'Algo deu errado' },
  warning: { label: 'Aviso', description: 'Atenção necessária' },
  notify: { label: 'Notificação', description: 'Nova notificação' },
  scan: { label: 'Scan', description: 'Varredura / carregamento' },
  powerup: { label: 'Power-up', description: 'Conquista e subida de patente' },
  coin: { label: 'Dracmas', description: 'Recebeu ou gastou Dracmas' },
  boot: { label: 'Sistema online', description: 'Login concluído' },
  type: { label: 'Digitação', description: 'Ao digitar em campos de texto' },
};
