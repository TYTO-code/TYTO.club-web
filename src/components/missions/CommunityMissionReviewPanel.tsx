import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Users, X } from 'lucide-react';

import DracmaAmount from '../dracmas/DracmaAmount';
import { useAlertModal } from '../AlertModalProvider';
import { useTranslation } from '../../hooks/useTranslation';
import { communityTierInfo } from '../../constants/communityMissionTiers';
import {
  approveCommunityContract,
  listCommunityReviews,
  rejectCommunityContract,
  type CommunityReviewItem,
} from '../../services/missionService';

interface CommunityMissionReviewPanelProps {
  userId: string;
  onReviewed?: () => void | Promise<void>;
}

/**
 * Fila de conclusões de missão da comunidade (docs/XP.md Art. 3º §2º-B, II): Conselheiro, Rex ou admin
 * confirma (paga) ou recusa com motivo. Quem pode e quanto paga decide a TYTO.club-API; aqui a própria
 * conclusão aparece desabilitada só para não convidar o clique.
 */
export default function CommunityMissionReviewPanel({ userId, onReviewed }: CommunityMissionReviewPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const { t, locale: language } = useTranslation();
  const c = t.missions.communityReview;
  const fill = (text: string, values: Record<string, string>) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
  const locale = language === 'pt' ? 'pt-BR' : language;
  const [items, setItems] = useState<CommunityReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await listCommunityReviews());
    } catch (error) {
      console.error('Erro ao carregar confirmações de missão da comunidade:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    listCommunityReviews()
      .then((list) => alive && setItems(list))
      .catch((error) => console.error('Erro ao carregar confirmações de missão da comunidade:', error))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Link de "Pendências" (/missions#confirmar-missoes): a seção só existe depois de carregar.
  useEffect(() => {
    if (!loading && items.length > 0 && window.location.hash === '#confirmar-missoes') {
      document.getElementById('confirmar-missoes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [loading, items.length]);

  const approve = async (item: CommunityReviewItem) => {
    const ok = await showConfirm(
      fill(c.confirmMessage, { name: item.completerName, title: item.missionTitle, xp: item.rewardXp.toLocaleString(locale) }),
      { title: c.confirmTitle, confirmLabel: c.confirmLabel }
    );
    if (!ok) return;
    setBusyId(item.contractId);
    try {
      await approveCommunityContract(item.contractId);
      showAlert(fill(c.approved, { name: item.completerName, xp: item.rewardXp.toLocaleString(locale) }), {
        type: 'success',
      });
      await Promise.all([load(), onReviewed?.()]);
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.failed, { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (item: CommunityReviewItem) => {
    const text = reason.trim();
    if (!text) {
      showAlert(c.reasonRequired, { type: 'warning' });
      return;
    }
    setBusyId(item.contractId);
    try {
      await rejectCommunityContract(item.contractId, text);
      showAlert(c.rejected, { type: 'info' });
      setRejecting(null);
      setReason('');
      await load();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.failed, { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  if (loading || items.length === 0) return null;

  return (
    <section id="confirmar-missoes" aria-labelledby="confirmar-missoes-titulo" className="mb-10 cmd-card p-5">
      <header className="mb-4 flex items-center gap-3">
        <div className="rounded-lg bg-violet-500/15 p-2 text-violet-300">
          <Users size={18} />
        </div>
        <div>
          <h2 id="confirmar-missoes-titulo" className="text-sm font-black uppercase tracking-wider text-white">
            {c.title}
          </h2>
          <p className="text-xs text-slate-400">
            {c.subtitle}
          </p>
        </div>
        <span className="ml-auto rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs font-bold text-violet-200">
          {items.length}
        </span>
      </header>

      <ul className="space-y-3">
        {items.map((item) => {
          const tier = communityTierInfo(item.communityTier);
          const own = item.completerUid === userId;
          const busy = busyId === item.contractId;
          return (
            <li key={item.contractId} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-violet-300">
                    {tier ? `${tier.label} · ${tier.name}` : c.fallbackTitle}
                  </p>
                  <p className="mt-1 break-words text-sm font-bold text-white">{item.missionTitle}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {c.completedBy} <span className="text-slate-200">{item.completerName}</span>
                    {item.requestedAt ? ` ${c.on} ${new Date(item.requestedAt).toLocaleString(locale)}` : ''}
                  </p>
                </div>
                <div className="flex items-baseline gap-3 sm:flex-col sm:items-end sm:gap-0">
                  <p className="text-sm font-black text-violet-200">{item.rewardXp.toLocaleString(locale)} XP</p>
                  <DracmaAmount value={item.rewardDracmas} tone="gold" size="sm" />
                </div>
              </div>

              {rejecting === item.contractId ? (
                <div className="mt-3 space-y-2">
                  <label htmlFor={`motivo-${item.contractId}`} className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    {c.reasonLabel}
                  </label>
                  <textarea
                    id={`motivo-${item.contractId}`}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    maxLength={500}
                    rows={2}
                    disabled={busy}
                    className="w-full resize-none rounded-lg border border-white/10 bg-black/30 p-2.5 text-sm text-white outline-none focus:border-rose-500/50"
                    placeholder={c.reasonPlaceholder}
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRejecting(null);
                        setReason('');
                      }}
                      disabled={busy}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold uppercase text-slate-400 hover:text-white"
                    >
                      {c.back}
                    </button>
                    <button
                      type="button"
                      onClick={() => void reject(item)}
                      disabled={busy}
                      className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold uppercase text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {busy ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
                      {c.reject}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  {own && <span className="mr-auto self-center text-xs text-slate-500">{c.own}</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setRejecting(item.contractId);
                      setReason('');
                    }}
                    disabled={own || busyId !== null}
                    className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold uppercase text-slate-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <X size={14} />
                    {c.reject}
                  </button>
                  <button
                    type="button"
                    onClick={() => void approve(item)}
                    disabled={own || busyId !== null}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold uppercase text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    {c.approve}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
