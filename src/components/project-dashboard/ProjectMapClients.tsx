import { useState } from 'react';
import { Check, Globe2, Loader2, Trash2 } from 'lucide-react';
import CityPicker from '../map/CityPicker';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useMapClients } from '../../hooks/useMapClients';
import { useProjectMapColors } from '../../hooks/useProjectMapColors';
import { useProjectMapColorOwners } from '../../hooks/useProjectMapColorOwners';
import { addMapClient, removeMapClient, setProjectMapColor } from '../../services/mapClientService';
import { resolveTeamColor } from '../../utils/mapTeams';
import { MAP_COLOR_GROUPS } from '../../utils/mapColors';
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
  const COUNTRY_OPTIONS = useCountryOptions();
  const { clients } = useMapClients(projectId);
  const teamColors = useProjectMapColors();
  const colorOwners = useProjectMapColorOwners();
  const myColor = resolveTeamColor(projectId, teamColors);
  const takenByOthers = new Set(Object.entries(teamColors).filter(([id]) => id !== projectId).map(([, color]) => color));
  const [country, setCountry] = useState(COUNTRY_OPTIONS[0]?.code ?? 'BR');
  const [city, setCity] = useState<City | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [colorError, setColorError] = useState<string | null>(null);
  const [savingColor, setSavingColor] = useState(false);

  const pickColor = async (color: string) => {
    if (color === myColor || savingColor) return;
    setSavingColor(true);
    setColorError(null);
    try {
      await setProjectMapColor(projectId, color);
    } catch (failure) {
      setColorError(failure instanceof Error ? failure.message : 'Não foi possível escolher essa cor.');
    } finally {
      setSavingColor(false);
    }
  };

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
        <Globe2 className="w-4 h-4" style={{ color: myColor }} aria-hidden="true" /> Clientes no Mapa das Pólis
      </h3>
      <p className="text-[11px] leading-relaxed text-slate-500 mb-4">
        Por padrão nenhuma cidade de cliente é divulgada. Cada cidade que você adicionar aqui acende no mapa com a cor da equipe, para todos os membros —
        sem o nome do cliente.
      </p>

      <div className="mb-4">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Cor da equipe no mapa</p>
        <div className="space-y-2">
          {MAP_COLOR_GROUPS.map((group) => (
            <div key={group.id} role="group" aria-label={`Cores ${group.label.toLowerCase()}`}>
              <p className="mb-1 text-[9px] font-bold uppercase tracking-widest text-slate-500">{group.label}</p>
              <div className="grid grid-cols-[repeat(11,1.5rem)] gap-1.5">
                {group.colors.map((color) => {
                  const takenByAnother = takenByOthers.has(color) && color !== myColor;
                  const selected = color === myColor;
                  const owners = colorOwners[color] ?? [];
                  const ownerText = owners.length ? `Em uso: ${owners.join(', ')}` : '';
                  return (
                    <button
                      key={color}
                      type="button"
                      disabled={takenByAnother || savingColor}
                      onClick={() => pickColor(color)}
                      title={ownerText ? `${color} · ${ownerText}` : color}
                      aria-label={`${selected ? 'Cor atual' : 'Escolher cor'} ${color}${takenByAnother ? ' (indisponível, já em uso)' : ''}${ownerText ? `. ${ownerText}` : ''}`}
                      aria-pressed={selected}
                      className="relative h-6 w-6 rounded-full border-2 transition-all disabled:cursor-not-allowed disabled:opacity-30"
                      style={{ backgroundColor: color, borderColor: selected ? '#fff' : 'transparent' }}
                    >
                      {selected && <Check className="absolute inset-0 m-auto w-3.5 h-3.5 text-black/70" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {Object.keys(colorOwners).length > 0 && (
          <ul aria-label="Cores já escolhidas" className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            {Object.entries(colorOwners).map(([color, titles]) => (
              <li key={color} className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                {titles.join(', ')}
              </li>
            ))}
          </ul>
        )}
        {colorError && <p role="alert" className="mt-2 text-xs text-rose-300">{colorError}</p>}
      </div>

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
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: myColor }} aria-hidden="true" />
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
