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
  const onDemand = state.modo === 'sob_demanda';
  if (!state.online) {
    return {
      tone: 'error',
      active,
      headline: onDemand
        ? 'O coletor não deu sinal nos últimos 30 minutos — os pedidos ficam na fila até ele rodar.'
        : 'Coletor desligado — ninguém está buscando leads agora.',
      hint: onDemand
        ? 'Peça a quem cuida do servidor para conferir a tarefa agendada do coletor (docs/RAILWAY.md, no repositório do Mercúrio).'
        : 'Peça a quem cuida do servidor para ligar o coletor (docs/COLETA.md, no repositório do Mercúrio).',
    };
  }
  const files = state.arquivos_cnpj;
  // Com a Receita em fluxo não há pasta de arquivos: o coletor baixa na hora, então "sem arquivos" não se aplica.
  if (state.receita !== 'fluxo' && (!files || files.estabelecimentos === 0 || files.empresas === 0)) {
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
  if (pending) return { tone: 'busy', active, headline: `Coleta na fila: ${pending.perfil}. ${onDemand ? 'O coletor roda a cada poucos minutos e pega este pedido.' : 'O coletor pega em instantes.'}` };

  const last = state.pedidos[0];
  if (last?.status === 'falhou') {
    return { tone: 'warn', active, headline: `A última coleta não publicou leads: ${last.resultado ?? 'falhou'}` };
  }
  if (last?.status === 'concluida') {
    return { tone: 'ok', active, headline: `Coletor ativo. Última coleta — ${last.resultado ?? 'concluída'}` };
  }
  return { tone: 'ok', active, headline: onDemand
      ? 'Coletor sob demanda pronto. Um Conselheiro pede a coleta em "Executar agora", na aba Perfis de busca.'
      : 'Coletor ativo. Um Conselheiro pede a coleta em "Executar agora", na aba Perfis de busca.',
  };
}
