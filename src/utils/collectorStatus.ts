import type { CollectorState } from '../types/leads';

export type CollectorTone = 'ok' | 'warn' | 'error' | 'busy';

export interface CollectorSummary {
  tone: CollectorTone;
  headline: string;
  /** O que fazer a seguir, quando algo impede a coleta. */
  hint?: string;
  /** Há coleta na fila ou rodando (a tela volta a perguntar de tempos em tempos). */
  active: boolean;
}

/**
 * Traduz o estado do coletor numa frase para o painel. Só o que o servidor informou: nada de número inventado.
 * Ordem de prioridade: coletor fora do ar → sem arquivos da Receita → coleta em curso → última falha → tudo certo.
 */
export function summarizeCollector(state: CollectorState): CollectorSummary {
  const active = state.pedidos.some((p) => p.status === 'pendente' || p.status === 'rodando');
  if (!state.online) {
    return {
      tone: 'error',
      active,
      headline: 'Coletor desligado — ninguém está buscando leads agora.',
      hint: 'Peça a quem cuida do servidor para ligar o coletor (docs/COLETA.md, no repositório do Mercúrio).',
    };
  }
  const files = state.arquivos_cnpj;
  if (!files || files.estabelecimentos === 0 || files.empresas === 0) {
    return {
      tone: 'warn',
      active,
      headline: 'Coletor ativo, mas sem os arquivos da Receita Federal — não há de onde tirar empresas.',
      hint: 'Baixe os dados abertos de CNPJ para a pasta do coletor (comando baixar-cnpj, em docs/COLETA.md).',
    };
  }
  const running = state.pedidos.find((p) => p.status === 'rodando');
  if (running) return { tone: 'busy', active, headline: `Coletando agora: ${running.perfil}. Os leads aparecem aqui quando terminar.` };
  const pending = state.pedidos.find((p) => p.status === 'pendente');
  if (pending) return { tone: 'busy', active, headline: `Coleta na fila: ${pending.perfil}. O coletor pega em instantes.` };

  const last = state.pedidos[0];
  if (last?.status === 'falhou') {
    return { tone: 'warn', active, headline: `A última coleta não publicou leads: ${last.resultado ?? 'falhou'}` };
  }
  if (last?.status === 'concluida') {
    return { tone: 'ok', active, headline: `Coletor ativo. Última coleta — ${last.resultado ?? 'concluída'}` };
  }
  return { tone: 'ok', active, headline: 'Coletor ativo. A primeira coleta começa sozinha quando houver um perfil de busca ativo.' };
}
