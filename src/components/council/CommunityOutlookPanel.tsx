import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, TrendingUp } from 'lucide-react';
import { COMMUNITY_OUTLOOK_CONTENT } from '../../content/communityOutlook';
import { useTranslation } from '../../hooks/useTranslation';
import { fetchCommunityOutlook } from '../../services/communityOutlookService';
import {
  backtestHitRate,
  sparklinePoints,
  type CommunityOutlook,
  type OutlookSeries,
} from '../../utils/communityOutlook';
import './CommunityOutlookPanel.css';

/**
 * "Rumo da TYTO": projeção semanal da comunidade (membros novos, missões pagas, Dracmas emitidos), em faixa,
 * com o acerto das semanas passadas. A API calcula e decide quem vê; sem histórico suficiente mostra
 * "dados insuficientes" em vez de um número.
 */
export default function CommunityOutlookPanel() {
  const { locale } = useTranslation();
  const c = COMMUNITY_OUTLOOK_CONTENT[locale] ?? COMMUNITY_OUTLOOK_CONTENT.pt;
  const [data, setData] = useState<CommunityOutlook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchCommunityOutlook());
    } catch {
      setError(c.loadError);
    } finally {
      setLoading(false);
    }
  }, [c.loadError]);

  useEffect(() => {
    void load();
  }, [load]);

  const fmt = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n);

  const renderSeries = (series: OutlookSeries) => {
    const hit = backtestHitRate(series.backtest);
    const points = sparklinePoints(series.history);
    return (
      <div key={series.id} className="outlook__card">
        <span className="outlook__label">{c.series[series.id]}</span>
        {series.projection ? (
          <>
            <span className="outlook__label">{c.nextWeeks(series.horizonWeeks)}</span>
            <span className="outlook__value">{c.range(fmt(series.projection.low), fmt(series.projection.high))}</span>
            <span className="outlook__sub">{c.expected(fmt(series.projection.expected))}</span>
          </>
        ) : (
          <p className="outlook__muted">{c.insufficient}</p>
        )}
        {points && (
          <svg className="outlook__spark" viewBox="0 0 160 36" preserveAspectRatio="none" role="img" aria-label={c.history}>
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        )}
        {series.projection && (
          <p className="outlook__muted">
            {hit ? c.accuracy(hit.inside, hit.tested) : c.accuracyNone}
            {series.backtest?.meanErrorPct != null && hit ? ` ${c.error(series.backtest.meanErrorPct)}` : ''}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="outlook">
      <div className="outlook__head">
        <div>
          <h4 className="outlook__title">
            <TrendingUp className="w-4 h-4 text-cyan-300" />
            {c.title}
          </h4>
          <p className="outlook__hint">{c.intro}</p>
        </div>
        <button type="button" className="outlook__refresh" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {c.refresh}
        </button>
      </div>
      {error && <p className="outlook__error">{error}</p>}
      {!data && loading ? (
        <p className="outlook__muted">{c.loading}</p>
      ) : (
        data && <div className="outlook__grid">{data.series.map(renderSeries)}</div>
      )}
      <p className="outlook__footnote">{c.footnote}</p>
    </section>
  );
}
