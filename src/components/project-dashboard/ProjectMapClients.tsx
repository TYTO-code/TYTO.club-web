import { useState } from 'react';
import { Globe2, Loader2, Trash2 } from 'lucide-react';
import CityPicker from '../map/CityPicker';
import { COUNTRY_OPTIONS } from '../../constants/countries';
import { useMapClients } from '../../hooks/useMapClients';
import { addMapClient, removeMapClient } from '../../services/mapClientService';
import { teamColor } from '../../utils/mapTeams';
import type { City } from '../../utils/cities';

interface ProjectMapClientsProps {
  projectId: string;
  projectTitle: string;
  uid: string;
}

/**
 * Onde o projeto divulga clientes no Mapa das Pólis. **Opt-in por cliente**: só aparece no mapa a cidade que o
 * líder adiciona aqui; nada é divulgado por padrão e o nome do cliente nunca é pedido nem gravado.
 */
export default function ProjectMapClients({ projectId, projectTitle, uid }: ProjectMapClientsProps) {
  const { clients } = useMapClients(projectId);
  const [country, setCountry] = useState(COUNTRY_OPTIONS[0]?.code ?? 'BR');
  const [city, setCity] = useState<City | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    if (!city) return;
    setBusy('add');
    setError(null);
    try {
      await addMapClient({ id: projectId, title: projectTitle }, city, uid);
      setCity(null);
    } catch (failure) {
      console.error('Erro ao divulgar cliente no mapa:', failure);
      setError('Não foi possível divulgar a cidade. Só o líder do projeto pode.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await removeMapClient(id);
    } catch (failure) {
      console.error('Erro ao remover cidade do mapa:', failure);
      setError('Não foi possível remover.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-label="Clientes no Mapa das Pólis" className="p-6 cmd-card">
      <h3 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider mb-1">
        <Globe2 className="w-4 h-4" style={{ color: teamColor(projectId) }} aria-hidden="true" /> Clientes no Mapa das Pólis
      </h3>
      <p className="text-[11px] leading-relaxed text-slate-500 mb-4">
        Por padrão nenhuma cidade de cliente é divulgada. Cada cidade que você adicionar aqui acende no mapa com a cor da equipe, para todos os membros —
        sem o nome do cliente.
      </p>

      <div className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
          País
          <select
            value={country}
            onChange={(event) => {
              setCountry(event.target.value);
              setCity(null);
            }}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          >
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <CityPicker label="Cidade do cliente" countryCode={country} value={city} onChange={setCity} disabled={busy === 'add'} />
        <button
          type="button"
          onClick={add}
          disabled={!city || busy === 'add'}
          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-black uppercase tracking-widest text-emerald-300 disabled:opacity-40"
        >
          {busy === 'add' ? <Loader2 className="w-4 h-4 animate-spin" aria-label="Divulgando" /> : 'Divulgar'}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}

      {clients.length > 0 && (
        <ul className="mt-4 space-y-1">
          {clients.map((client) => (
            <li key={client.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-sm text-slate-200">
              <span className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: teamColor(projectId) }} aria-hidden="true" />
                <span className="truncate">{client.cityName}</span>
              </span>
              <button
                type="button"
                onClick={() => remove(client.id)}
                disabled={busy === client.id}
                aria-label={`Parar de divulgar ${client.cityName}`}
                className="p-1 text-slate-500 hover:text-amber-400 disabled:opacity-40"
              >
                {busy === client.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
