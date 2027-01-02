import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Inbox, Loader2, RefreshCw } from 'lucide-react';
import type { PendingVote, PendingVotes } from '../../types/pendingVotes';
import { deadlineLabel, isUrgent, pendingVoteTarget } from '../../utils/pendingVotes';

interface PendingVotesInboxProps {
  role: 'conselho' | 'rex';
  data: PendingVotes | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

/**
 * Caixa única de pendências de voto: tudo o que o Conselheiro (ou o Rex) ainda precisa votar ou
 * decidir, vindo de `GET /api/pending-votes`. Cada item leva à seção onde o voto já acontece — esta
 * caixa não vota. A API já tira o que o usuário votou, o que venceu e onde ele está impedido
 * (participação pessoal no Projeto, ser o alvo, etc.).
 */
export default function PendingVotesInbox({ role, data, loading, error, onRefresh }: PendingVotesInboxProps) {
  const items: PendingVote[] = data ? data[role] : [];
  const title = role === 'rex' ? 'Pendências do Rex' : 'Pendências do Conselho';

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <Inbox className="w-4 h-4 text-red-400" />
          {title}
          {items.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 text-[10px] font-mono">{items.length}</span>
          )}
        </h4>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white disabled:opacity-50 transition-colors"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Atualizar
        </button>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Tudo o que ainda espera o seu voto, em um lugar só. Some daqui assim que você vota.
      </p>

      {error && (
        <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 p-3 mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </p>
      )}

      {!data && loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-8">Carregando...</p>
      ) : items.length === 0 && !error ? (
        <p className="text-sm text-slate-500 text-center py-8 flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Nada pendente. Você está em dia.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((vote) => {
            const target = pendingVoteTarget(vote.kind, vote.role);
            const deadline = deadlineLabel(vote.closesAt);
            const urgent = isUrgent(vote.closesAt);
            return (
              <li key={`${vote.kind}:${vote.id}`}>
                <a
                  href={target.href}
                  className={`p-4 cmd-card flex flex-col sm:flex-row sm:items-center gap-3 border transition-colors ${
                    urgent ? 'border-amber-500/40 hover:border-amber-400/70' : 'border-white/10 hover:border-red-400/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-widest text-red-300 mb-1">{target.label}</p>
                    <p className="text-sm font-bold text-white break-words">{vote.title}</p>
                    {vote.detail && <p className="text-xs text-slate-400 mt-1 break-words">{vote.detail}</p>}
                    {deadline && (
                      <p className={`text-[11px] mt-2 flex items-center gap-1 ${urgent ? 'text-amber-300' : 'text-slate-500'}`}>
                        <Clock className="w-3 h-3" />
                        {deadline}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-red-300">
                    {target.action}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
