import { useMemo, useState } from 'react';
import { Target } from 'lucide-react';
import { useSalesHub, upsertGoal } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { DEMO_SELLERS } from '../../data/salesHubSeed';
import { computeMonthRevenue, monthKey } from '../../utils/salesHubMetrics';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, StatTile, inputClass, labelClass } from './SalesHubUI';

const CURRENT_MONTH = monthKey(new Date().toISOString());

export default function SalesHubGoals() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const [month, setMonth] = useState(CURRENT_MONTH);

  const sellers = useMemo(() => {
    const list = [...DEMO_SELLERS];
    if (!list.some((s) => s.uid === session.uid)) list.push({ uid: session.uid, name: session.name });
    return list;
  }, [session.uid, session.name]);

  const rows = useMemo(
    () =>
      sellers.map((seller) => {
        const goal = data.goals.find((g) => g.sellerUid === seller.uid && g.month === month);
        const revenue = computeMonthRevenue(seller.uid, data, month);
        const target = goal?.targetValue ?? 0;
        const progressPercent = target > 0 ? Math.min(100, (revenue / target) * 100) : 0;
        return { seller, target, revenue, progressPercent, remaining: Math.max(0, target - revenue) };
      }),
    [sellers, data, month]
  );

  const myRow = rows.find((r) => r.seller.uid === session.uid) ?? null;

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Metas" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <label className={labelClass}>Mês</label>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputClass} w-auto`} />
        </div>

        {!session.canSeeAllSellers && myRow && (
          <SectionCard icon={Target} title="Sua Meta do Mês">
            <div className="space-y-3">
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-white/10">
                <div className="bg-gradient-to-r from-violet-500 to-fuchsia-600 h-full rounded-full" style={{ width: `${myRow.progressPercent}%` }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatTile label="Meta" value={formatCurrencyBRL(myRow.target)} />
                <StatTile label="Realizado" value={formatCurrencyBRL(myRow.revenue)} tone="emerald" />
                <StatTile label="Percentual" value={`${myRow.progressPercent.toFixed(0)}%`} tone="violet" />
                <StatTile label="Restante" value={formatCurrencyBRL(myRow.remaining)} tone="amber" />
              </div>
            </div>
          </SectionCard>
        )}

        {session.canSeeAllSellers && (
          <SectionCard icon={Target} title="Metas do Time Comercial" description="Só gestores/admins podem definir a meta de cada vendedor">
            <div className="space-y-3">
              {rows.map((row) => (
                <div key={row.seller.uid} className="rounded-lg border border-white/10 bg-black/20 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-bold text-white">{row.seller.name}</p>
                    <div className="flex items-center gap-2">
                      <span className={labelClass}>Meta (R$)</span>
                      <input
                        type="number"
                        min={0}
                        defaultValue={row.target}
                        onBlur={(e) => upsertGoal(row.seller.uid, row.seller.name, month, Number(e.target.value))}
                        className={`${inputClass} w-32`}
                      />
                    </div>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-white/10">
                    <div className="bg-gradient-to-r from-violet-500 to-fuchsia-600 h-full rounded-full" style={{ width: `${row.progressPercent}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                    <span>{formatCurrencyBRL(row.revenue)} realizado</span>
                    <span>{row.progressPercent.toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
