import { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { getSemesterBounds } from '../../utils/semester';
import { computeSemesterStats, getSemesterReport, submitSemesterReport } from '../../services/polisSemesterReportService';
import { usePolisSemesterReports } from '../../hooks/usePolisSemesterReports';
import { useAlertModal } from '../AlertModalProvider';
import type { Polis } from '../../types/polis';
import type { PolisSemesterReportStats } from '../../types/polisSemesterReport';
import type { PolisIPPResult } from '../../utils/polisIPP';

interface PolisSemesterReportPanelProps {
  polis: Polis;
  currentUid: string;
  currentName: string;
}

const STAT_ROWS: { key: keyof PolisSemesterReportStats; label: string }[] = [
  { key: 'budgetUsedDracmas', label: 'Orçamento usado (Ð)' },
  { key: 'missionsCount', label: 'Missões/eventos locais' },
  { key: 'missionsEngagementCount', label: '- das quais, de integração' },
  { key: 'mediationsCount', label: 'Mediações registradas' },
  { key: 'mediationsOverturnedCount', label: '- revertidas por contestação' },
  { key: 'councilRequestsCount', label: 'Solicitações ao Conselho' },
  { key: 'operationalRolesNominatedCount', label: 'Responsáveis operacionais nomeados' },
];

export default function PolisSemesterReportPanel({ polis, currentUid, currentName }: PolisSemesterReportPanelProps) {
  const { showAlert } = useAlertModal();
  const { reports, loading: loadingReports, refresh } = usePolisSemesterReports(polis.id);

  const bounds = getSemesterBounds();
  const [preview, setPreview] = useState<PolisSemesterReportStats | null>(null);
  const [previewIpp, setPreviewIpp] = useState<PolisIPPResult | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [contextSummary, setContextSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);

    Promise.all([
      computeSemesterStats({ polisId: polis.id, bounds, operationalRoles: polis.operationalRoles ?? [], polisCreatedAt: polis.createdAt }),
      getSemesterReport(polis.id, bounds.year, bounds.half),
    ])
      .then(([{ stats, ipp }, existing]) => {
        if (cancelled) return;
        setPreview(stats);
        setPreviewIpp(ipp);
        setAlreadySubmitted(!!existing);
      })
      .catch((error) => {
        console.error('Erro ao calcular prévia da prestação de contas:', error);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polis.id, bounds.year, bounds.half]);

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      await submitSemesterReport({
        polisId: polis.id,
        polisName: polis.name,
        countryCode: polis.countryCode,
        bounds,
        tribunoUid: currentUid,
        tribunoName: currentName,
        contextSummary,
        operationalRoles: polis.operationalRoles ?? [],
        polisCreatedAt: polis.createdAt,
      });
      setAlreadySubmitted(true);
      setContextSummary('');
      refresh();
      showAlert('Prestação de contas enviada ao Conselho.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar a prestação de contas.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <FileText className="w-4 h-4 text-emerald-400" />
        Prestação de Contas Semestral
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Composta automaticamente a partir dos registros já obrigatórios do semestre - pública pros
        membros da Polis, sem identificar partes de mediação (Art. 7º).
      </p>

      <div className="bg-black/20 border border-white/5 rounded-lg p-4 mb-5">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-3">{bounds.label} - em andamento</p>
        {loadingPreview || !preview ? (
          <p className="text-sm text-slate-500 font-mono">Carregando...</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {STAT_ROWS.map((row) => (
              <div key={row.key}>
                <p className="text-lg font-black text-white font-mono">{preview[row.key].toLocaleString('pt-BR')}</p>
                <p className="text-[10px] text-slate-500">{row.label}</p>
              </div>
            ))}
          </div>
        )}
        {previewIpp && (
          <div className="mb-4 flex items-center gap-2 text-xs">
            <span className="text-slate-500">IPP deste período:</span>
            {previewIpp.partialScore !== null ? (
              <span className="font-black text-emerald-400 font-mono">{previewIpp.partialScore.toFixed(1)}</span>
            ) : (
              <span className="text-slate-500 font-mono">sem dado ainda</span>
            )}
            <span className="text-slate-600 font-mono">({previewIpp.coveredWeight}/100 do peso oficial coberto)</span>
          </div>
        )}

        {alreadySubmitted ? (
          <p className="text-sm text-emerald-400 font-mono">Já enviada - este período está fechado.</p>
        ) : (
          <>
            <textarea
              value={contextSummary}
              onChange={(event) => setContextSummary(event.target.value)}
              placeholder="Resumo de contexto (opcional)"
              rows={2}
              disabled={isSubmitting}
              className="w-full bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all disabled:opacity-50 mb-3"
            />
            <button
              type="button"
              disabled={isSubmitting || loadingPreview}
              onClick={handleSubmit}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 h-11 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar ao Conselho'}
            </button>
          </>
        )}
      </div>

      {loadingReports ? (
        <p className="text-sm text-slate-500 font-mono">Carregando histórico...</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum relatório enviado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {reports.map((report) => (
            <div key={report.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
              <p className="text-xs font-bold text-slate-200">{report.label}</p>
              <p className="text-xs text-slate-500 mt-1">
                {report.stats.missionsCount} missões · {report.stats.mediationsCount} mediações ·{' '}
                {report.stats.budgetUsedDracmas.toLocaleString('pt-BR')} Ð usados
                {report.ipp && (
                  <>
                    {' · IPP '}
                    <span className="font-bold text-emerald-400">{report.ipp.partialScore !== null ? report.ipp.partialScore.toFixed(1) : '-'}</span>
                  </>
                )}
              </p>
              {report.contextSummary && <p className="text-xs text-slate-400 italic mt-1">"{report.contextSummary}"</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
