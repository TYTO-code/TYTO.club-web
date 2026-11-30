import { useEffect, useState } from 'react';
import { listPotDonations, type PotDonation } from '../../services/economyService';
import DracmaAmount from './DracmaAmount';

interface PotDonationHistoryProps {
  countryCode: string;
  label: string;
  /** Muda depois de uma doação, para recarregar. */
  refreshKey?: string | number;
}

/** Últimas doações ao Pote Régio de um reino, com o nome de quem doou (feed de transparência). */
export default function PotDonationHistory({ countryCode, label, refreshKey = '' }: PotDonationHistoryProps) {
  const key = `${countryCode}:${refreshKey}`;
  const [result, setResult] = useState<{ key: string; items: PotDonation[]; failed: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    listPotDonations(countryCode)
      .then((items) => {
        if (!cancelled) setResult({ key, items, failed: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, items: [], failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [countryCode, key]);

  const current = result?.key === key ? result : null;

  return (
    <div className="border-t border-white/5 pt-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Doações ao Pote · {label}</p>
      {!current && <p className="text-xs text-slate-500">Carregando…</p>}
      {current?.failed && <p className="text-xs text-slate-500">Não foi possível carregar o histórico.</p>}
      {current && !current.failed && current.items.length === 0 && <p className="text-xs text-slate-500">Nenhuma doação ainda.</p>}
      {current && !current.failed && current.items.length > 0 && (
        <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {current.items.map((donation) => (
            <li key={donation.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate text-slate-300">
                {donation.donorName}
                {donation.createdAt && <span className="ml-2 text-slate-500">{new Date(donation.createdAt).toLocaleDateString('pt-BR')}</span>}
              </span>
              <DracmaAmount value={donation.amount} size="sm" tone="gold" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
