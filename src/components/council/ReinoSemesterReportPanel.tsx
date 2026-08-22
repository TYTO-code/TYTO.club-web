import { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { getSemesterBounds } from '../../utils/semester';
import { computeReinoSemesterStats, getReinoSemesterReport, submitReinoSemesterReport } from '../../services/reinoSemesterReportService';
import { useReinoSemesterReports } from '../../hooks/useReinoSemesterReports';
import { useAlertModal } from '../AlertModalProvider';
import type { ReinoSemesterReportStats } from '../../types/reinoSemesterReport';

interface ReinoSemesterReportPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

const STAT_ROWS: { key: keyof ReinoSemesterReportStats; label: string }[] = [
  { key: 'tribunosNomeadosCount', label: 'Tribunos nomeados' },
  { key: 'disputasJulgadasCount', label: 'Disputas de missão julgadas' },
  { key: 'disputasRevertidasCount', label: '— das quais, revertidas' },
  { key: 'mintAprovadoCount', label: 'Propostas de mint aprovadas' },
  { key: 'rexDecisionsCount', label: 'Decisões do Rex (volume, não conteúdo)' },
  { key: 'poteRegiaoUsadoDracmas', label: 'Pote Régio usado (Ð)' },
];

/** Prestação de contas semestral do Conselho ao Dominatium e ao reino (`docs/ADMINISTRACAO_REINO.md` Art. 9º). */
export default function ReinoSemesterReportPanel({ countryCode, currentUid, currentName }: ReinoSemesterReportPanelProps) {
  const { showAlert } = useAlertModal();
  const { reports, loading: loadingReports, refresh } = useReinoSemesterReports(countryCode);

  const bounds = getSemesterBounds();
  const [preview, setPreview] = useState<ReinoSemesterReportStats | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [contextSummary, setContextSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);

    Promise.all([
      computeReinoSemesterStats({ countryCode, bounds }),
      getReinoSemesterReport(countryCode, bounds.year, bounds.half),
    ])
      .then(([stats, existing]) => {
        if (cancelled) return;
        setPreview(stats);
        setAlreadySubmitted(!!existing);
      })
      .catch((error) => console.error('Erro ao calcular prévia do relatório do Conselho:', error))
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryCode, bounds.year, bounds.half]);

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      await submitReinoSemesterReport({ countryCode, bounds, submittedByUid: currentUid, submittedByName: currentName, contextSummary });
      setAlreadySubmitted(true);
      setContextSummary('');
      refresh();
      showAlert('Relatório de atividade enviado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar o relatório.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <FileText className="w-4 h-4 text-red-400" />
        Relatório de Atividade do Conselho
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Composto automaticamente a partir dos registros já obrigatórios do semestre — público a
        qualquer membro do reino (Art. 9º).
      </p>

      <div className="bg-black/20 border border-white/5 rounded-lg p-4">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-3">{bounds.label} — em andamento</p>
        {loadingPreview || !preview ? (
          <p className="text-sm text-slate-500 font-mono">Carregando...</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
            {STAT_ROWS.map((row) => (
              <div key={row.key}>
                <p className="text-lg font-black text-white font-mono">{preview[row.key].toLocaleString('pt-BR')}</p>
                <p className="text-[10px] text-slate-500">{row.label}</p>
              </div>
            ))}
          </div>
        )}

        {alreadySubmitted ? (
          <p className="text-sm text-emerald-400 font-mono">Já enviado — este período está fechado.</p>
        ) : (
          <>
            <textarea
              value={contextSummary}
              onChange={(event) => setContextSummary(event.target.value)}
              placeholder="Resumo de contexto (opcional)"
              rows={2}
              disabled={isSubmitting}
              className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all disabled:opacity-50 mb-3"
            />
            <button
              type="button"
              disabled={isSubmitting || loadingPreview}
              onClick={handleSubmit}
              className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 h-11 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar relatório'}
            </button>
          </>
        )}
      </div>

      {!loadingReports && reports.length > 0 && (
        <div className="flex flex-col gap-2 mt-4">
          {reports.map((report) => (
            <div key={report.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
              <p className="text-xs font-bold text-slate-200">{report.label}</p>
              <p className="text-xs text-slate-500 mt-1">
                {report.stats.tribunosNomeadosCount} Tribunos nomeados · {report.stats.disputasJulgadasCount} disputas ·{' '}
                {report.stats.poteRegiaoUsadoDracmas.toLocaleString('pt-BR')} Ð do Pote Régio
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
