import { CalendarDays, Landmark, MapPin, Target, UserCheck, Users, X } from 'lucide-react';
import type { Polis } from '../../types/polis';
import { usePolisCard } from '../../hooks/usePolisCard';
import { formatIsoDate, pluralize } from '../../utils/polisCard';

interface PolisCardProps {
  polis: Polis;
  members: number;
  countryName: string;
  /** A Pólis é a do membro que está olhando. */
  mine?: boolean;
  /** A posição é aproximada (a Pólis ainda não tem cidade cadastrada). */
  approximate?: boolean;
  onClose: () => void;
}

/**
 * Cartão da Pólis no mapa: cidade, membros, Tribuno, missões e eventos locais. Os números são reais e
 * agregados — nenhum perfil de membro aparece aqui (só o Tribuno, cargo público da Carta).
 */
export default function PolisCard({ polis, members, countryName, mine = false, approximate = false, onClose }: PolisCardProps) {
  const { data, loading } = usePolisCard(polis);
  const event = data?.events.highlight ?? null;
  const eventIsOngoing = Boolean(event && data?.events.ongoing.some((item) => item.id === event.id));

  return (
    <section aria-label={`Pólis ${polis.name}`} className="relative mx-2 mt-1 mb-2 rounded-xl border border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-transparent p-4">
      <button type="button" onClick={onClose} aria-label="Fechar cartão da Pólis" className="absolute right-2 top-2 w-7 h-7 rounded-md text-slate-500 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors">
        <X className="w-4 h-4" />
      </button>

      <p className="pr-8 text-lg font-black leading-tight text-white">{polis.name}</p>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
        <MapPin className="w-3 h-3 text-amber-300" aria-hidden="true" />
        {[polis.cityName, countryName].filter(Boolean).join(' · ')}
        {approximate && <span className="text-slate-600"> (posição aproximada)</span>}
      </p>
      {mine && (
        <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-300">
          <UserCheck className="w-3 h-3" aria-hidden="true" /> Sua Pólis
        </p>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-black/30 p-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500"><Users className="w-3 h-3" aria-hidden="true" /> Membros</dt>
          <dd className="mt-0.5 font-mono text-base font-black text-amber-300 tabular-nums">{members}</dd>
        </div>
        <div className="rounded-lg bg-black/30 p-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500"><Target className="w-3 h-3" aria-hidden="true" /> Missões locais</dt>
          <dd className="mt-0.5 font-mono text-base font-black text-amber-300 tabular-nums">{loading ? '…' : (data?.localMissions ?? 0)}</dd>
        </div>
        <div className="col-span-2 rounded-lg bg-black/30 p-2">
          <dt className="text-[10px] uppercase tracking-widest text-slate-500">Projetos</dt>
          <dd className="mt-0.5 font-mono text-base font-black text-amber-300 tabular-nums">{loading ? '…' : (data?.projects ?? '—')}</dd>
        </div>
        <div className="col-span-2 rounded-lg bg-black/30 p-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500"><Landmark className="w-3 h-3" aria-hidden="true" /> Tribuno</dt>
          <dd className="mt-0.5 text-sm font-bold text-white">
            {loading ? '…' : polis.tribunoUid ? (data?.tribunoName ?? 'Em exercício') : <span className="font-normal text-slate-500">Sem Tribuno por enquanto</span>}
          </dd>
        </div>
        <div className="col-span-2 rounded-lg bg-black/30 p-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500"><CalendarDays className="w-3 h-3" aria-hidden="true" /> Eventos</dt>
          <dd className="mt-0.5 text-sm text-slate-200">
            {loading ? (
              '…'
            ) : event ? (
              <>
                <span className="font-bold text-white">{event.name}</span>
                <span className="block text-[11px] text-slate-500">
                  {eventIsOngoing ? `em andamento até ${formatIsoDate(event.endDate)}` : `começa em ${formatIsoDate(event.startDate)}`}
                  {data && data.events.ongoing.length + data.events.upcoming.length > 1 && ` · +${pluralize(data.events.ongoing.length + data.events.upcoming.length - 1, 'evento', 'eventos')}`}
                </span>
              </>
            ) : (
              <span className="text-slate-500">Nenhum evento agora</span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
