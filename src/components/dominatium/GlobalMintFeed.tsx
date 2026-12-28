import { formatDracmas } from '../../utils/dracmas';
import { Globe2, Gavel, ScrollText } from 'lucide-react';
import { useGlobalMintFeed } from '../../hooks/useGlobalMintFeed';
import { extractPotCountryCode } from '../../services/economicDisputeService';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import type { LedgerEntry } from '../../types/ledger';

interface GlobalMintFeedProps {
  myCountryCode?: string;
  onOpenDispute: (entry: LedgerEntry) => void;
  onAuditLedger: (transactionId: string) => void;
}

export default function GlobalMintFeed({ myCountryCode, onOpenDispute, onAuditLedger }: GlobalMintFeedProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { entries, loading } = useGlobalMintFeed();

  return (
    <div className="hud-corners-cyan p-5 bg-cyan-500/[0.04] border border-cyan-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-cyan-400" />
          Monitoramento Global - Feed de Transparência
        </h3>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Emissões e gastos de Pote Nacional de todos os países - informativo, não exige decisão sua,
        exceto quando você exerce o direito de contestação.
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma emissão registrada ainda.</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => {
            const entryCountry = extractPotCountryCode(entry);
            const isExternal = entryCountry && entryCountry !== myCountryCode;
            const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === entryCountry)?.label ?? entryCountry;

            return (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 p-3 cmd-card papel-sem-moldura">
                <div className="min-w-0">
                  <p className="text-sm text-slate-100">
                    <span className="font-bold text-white">{countryLabel}</span> · {entry.type}
                  </p>
                  <p className="text-xs text-slate-500 truncate max-w-md">{entry.reason}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-dracma font-bold text-emerald-400">{formatDracmas(entry.amount)}</span>
                  <button
                    type="button"
                    onClick={() => onAuditLedger(entry.transactionId)}
                    title="Ver no Ledger"
                    className="p-1.5 rounded-md text-slate-400 hover:text-violet-300 hover:bg-violet-500/10 transition-colors"
                  >
                    <ScrollText className="w-4 h-4" />
                  </button>
                  {isExternal && (
                    <button
                      type="button"
                      onClick={() => onOpenDispute(entry)}
                      title="Abrir Disputa Econômica"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                    >
                      <Gavel className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
