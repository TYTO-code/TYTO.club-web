import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { useMandates } from '../../hooks/useMandates';
import { listSemesterReports } from '../../services/polisSemesterReportService';
import { listReinoSemesterReports } from '../../services/reinoSemesterReportService';

interface MandateHistoryPanelProps {
  uid: string;
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

const ROLE_LABEL: Record<string, string> = { conselheiro: 'Conselheiro', rex: 'Rex', tribuno: 'Tribuno' };
const ORIGIN_LABEL: Record<string, string> = {
  eleicao: 'Eleição',
  voto_popular: 'Voto popular',
  concessao_administrativa: 'Concessão administrativa',
};
const END_REASON_LABEL: Record<string, string> = {
  impeachment: 'Impeachment',
  exclusao: 'Exclusão por encolhimento do reino',
  renuncia: 'Renúncia',
  destituicao: 'Destituição pelo Conselho',
  nao_renovacao: 'Não-renovação pelo Conselho',
  fim_de_mandato: 'Encerrado',
};

/** Histórico de mandatos — público (`docs/REGISTRO_CONSELHEIROS.md` / `docs/REGISTRO_REX.md` Art. 4º). */
/** Quantos relatórios semestrais (Prestação de Contas / Relatório do Conselho) caíram dentro da
 * janela [início, fim] de cada mandato — complementa o registro público exigido pelo Art. 4º de
 * `docs/REGISTRO_CONSELHEIROS.md`/`docs/REGISTRO_REX.md`/`docs/REGISTRO_TRIBUNOS.md`. */
export default function MandateHistoryPanel({ uid }: MandateHistoryPanelProps) {
  const { mandates, loading } = useMandates(uid);
  const [reportCounts, setReportCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (mandates.length === 0) return;
    let cancelled = false;

    (async () => {
      const polisIds = Array.from(new Set(mandates.filter((m) => m.role === 'tribuno' && m.polisId).map((m) => m.polisId as string)));
      const countryCodes = Array.from(new Set(mandates.filter((m) => m.role !== 'tribuno').map((m) => m.countryCode)));

      const [polisEntries, reinoEntries] = await Promise.all([
        Promise.all(polisIds.map(async (polisId) => [polisId, await listSemesterReports(polisId)] as const)),
        Promise.all(countryCodes.map(async (countryCode) => [countryCode, await listReinoSemesterReports(countryCode)] as const)),
      ]);
      if (cancelled) return;

      const polisReportsMap = new Map(polisEntries);
      const reinoReportsMap = new Map(reinoEntries);

      const counts: Record<string, number> = {};
      mandates.forEach((mandate) => {
        const startMs = toMillis(mandate.startedAt) ?? 0;
        const endMs = toMillis(mandate.endedAt) ?? Date.now();
        const reports = mandate.role === 'tribuno' ? (mandate.polisId ? polisReportsMap.get(mandate.polisId) ?? [] : []) : reinoReportsMap.get(mandate.countryCode) ?? [];
        counts[mandate.id] = reports.filter((report) => {
          const submittedMs = toMillis(report.submittedAt);
          return submittedMs !== null && submittedMs >= startMs && submittedMs <= endMs;
        }).length;
      });
      setReportCounts(counts);
    })().catch((error) => console.error('Erro ao contar relatórios entregues por mandato:', error));

    return () => {
      cancelled = true;
    };
  }, [mandates]);

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <History className="w-4 h-4 text-red-400" />
        Meu Registro de Mandatos
      </h4>
      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : mandates.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum mandato registrado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {mandates.map((mandate) => (
            <div key={mandate.id} className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 cmd-card">
              <div>
                <p className="text-sm font-bold text-slate-200">
                  {ROLE_LABEL[mandate.role] ?? mandate.role}
                  <span className="text-slate-500 font-normal"> - {ORIGIN_LABEL[mandate.origin] ?? mandate.origin} · patente na posse: {mandate.tierAtStart || '-'}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {reportCounts[mandate.id] ?? 0} relatório(s) semestral(is) entregue(s) neste mandato
                </p>
              </div>
              <span
                className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md w-fit shrink-0 ${
                  mandate.endedAt ? 'bg-slate-500/10 text-slate-400' : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {mandate.endedAt ? (END_REASON_LABEL[mandate.endReason ?? ''] ?? 'Encerrado') : 'Em exercício'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
