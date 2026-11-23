import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import CityPicker from '../map/CityPicker';
import WorldCitySearch from '../map/WorldCitySearch';
import { createPolis } from '../../services/polisService';
import { createCountryWithFirstPolis } from '../../services/countryService';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { isValidCountryCode, newCountryMetropole, normalizeCountryCode } from '../../utils/countryRegistry';
import type { City } from '../../utils/cities';
import type { WorldCity } from '../../utils/worldCities';
import { useAlertModal } from '../AlertModalProvider';

interface PolisCreateFormProps {
  /** Admin escolhe o país; Conselheiro cria só no próprio reino (`fixedCountry`). */
  isAdmin: boolean;
  fixedCountry?: string;
  defaultCountry?: string;
  /** Avisa o painel de qual país está valendo (para o aviso de Colônia). */
  onCountryChange?: (countryCode: string) => void;
  /**
   * Reino do Conselheiro, quando ele pode cadastrar um país novo ao criar a Pólis (só reino pleno, vendo o
   * próprio reino). O país novo nasce como Colônia dele (docs/COLONIAS_E_METROPOLES.md Art. 2º).
   */
  foundingCountryCode?: string;
}

const inputClass =
  'bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50';

/**
 * Criação de Pólis. A Pólis é uma **cidade**: o Conselheiro escolhe a cidade (com busca) e o mapa
 * a coloca no ponto exato. O nome sugerido é o da cidade, mas pode ser trocado.
 */
export default function PolisCreateForm({ isAdmin, fixedCountry, defaultCountry = 'BR', onCountryChange, foundingCountryCode }: PolisCreateFormProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showAlert } = useAlertModal();
  const [name, setName] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const [city, setCity] = useState<City | null>(null);
  const [creating, setCreating] = useState(false);
  // Cidade num país que ainda não existe: país, nome e coordenadas digitados (não há lista de cidades para ele).
  const [newCountry, setNewCountry] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newCountryName, setNewCountryName] = useState('');
  const [newCityName, setNewCityName] = useState('');
  const [newLat, setNewLat] = useState('');
  const [newLng, setNewLng] = useState('');
  // Admin também cadastra: o reino escolhido na lista vira a Metrópole da Colônia.
  const metropoleCountryCode = newCountryMetropole({ isAdmin, foundingCountryCode, fixedCountry, selectedCountry: country });
  const canFoundCountry = !!metropoleCountryCode;
  const registeredCodes = useMemo(() => COUNTRY_OPTIONS.map((option) => option.code), [COUNTRY_OPTIONS]);

  // Escolher a cidade na busca preenche o resto; os campos continuam editáveis.
  const pickWorldCity = (picked: WorldCity) => {
    setNewCode(picked.countryCode);
    setNewCountryName(picked.countryName);
    setNewCityName(picked.name);
    setNewLat(String(picked.lat));
    setNewLng(String(picked.lng));
    if (!name.trim() || name.trim() === newCityName.trim()) setName(picked.name);
  };

  const effectiveCountry = isAdmin ? country : (fixedCountry ?? country);
  const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === effectiveCountry)?.label ?? effectiveCountry;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert('Informe o nome da Polis.', { type: 'warning' });
      return;
    }
    if (newCountry && canFoundCountry) {
      const code = normalizeCountryCode(newCode);
      const lat = Number(newLat.replace(',', '.'));
      const lng = Number(newLng.replace(',', '.'));
      if (!isValidCountryCode(code)) return showAlert('Informe o código do país com 2 letras (ex.: AR).', { type: 'warning' });
      if (code === 'GB' || COUNTRY_OPTIONS.some((option) => option.code === code)) return showAlert('Esse país já está cadastrado — escolha-o na lista.', { type: 'warning' });
      if (!newCountryName.trim()) return showAlert('Informe o nome do país.', { type: 'warning' });
      if (!newCityName.trim()) return showAlert('Informe a cidade da Polis.', { type: 'warning' });
      if (!newLat.trim() || !newLng.trim() || Math.abs(lat) > 90 || Math.abs(lng) > 180 || Number.isNaN(lat) || Number.isNaN(lng)) {
        return showAlert('Informe latitude (-90 a 90) e longitude (-180 a 180) da cidade.', { type: 'warning' });
      }
      setCreating(true);
      try {
        const created = await createCountryWithFirstPolis({
          polisName: trimmed,
          countryCode: code,
          countryName: newCountryName.trim(),
          cityName: newCityName.trim(),
          lat,
          lng,
          ...(isAdmin ? { metropoleCountryCode: metropoleCountryCode! } : {}),
        });
        setName(''); setNewCode(''); setNewCountryName(''); setNewCityName(''); setNewLat(''); setNewLng(''); setNewCountry(false);
        const metropoleLabel = COUNTRY_OPTIONS.find((option) => option.code === created.metropoleCountryCode)?.label ?? created.metropoleCountryCode;
        showAlert(`${created.countryName} cadastrado como Colônia de ${metropoleLabel}, com a Polis ${trimmed}.`, { type: 'success' });
      } catch (error) {
        console.error('Erro ao cadastrar país e criar Polis:', error);
        showAlert(error instanceof Error && error.message ? error.message : 'Não foi possível cadastrar o país e criar a Polis.', { type: 'error' });
      } finally {
        setCreating(false);
      }
      return;
    }
    if (!city) {
      showAlert('Escolha a cidade da Polis — é ela que a coloca no mapa.', { type: 'warning' });
      return;
    }

    setCreating(true);
    try {
      await createPolis(trimmed, effectiveCountry, { cityName: city.name, lat: city.lat, lng: city.lng });
      setName('');
      setCity(null);
      showAlert('Polis criada com sucesso.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao criar Polis:', error);
      showAlert('Não foi possível criar a Polis.', { type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 mb-5">
      <div>
        <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
          {isAdmin && newCountry ? 'Metrópole (reino que administra o país novo)' : 'País'}
        </span>
        {isAdmin ? (
          <select
            value={country}
            onChange={(event) => {
              setCountry(event.target.value);
              setCity(null);
              onCountryChange?.(event.target.value);
            }}
            disabled={creating}
            aria-label="País"
            className={`${inputClass} w-full cursor-pointer text-slate-200`}
          >
            {COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').map((option) => (
              <option key={option.code} value={option.code}>{option.label}</option>
            ))}
          </select>
        ) : (
          <span className="flex items-center h-11 px-3 rounded-lg bg-black/30 border border-white/5 text-sm text-slate-400 font-mono">{countryLabel}</span>
        )}
      </div>

      {canFoundCountry && (
        <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input type="checkbox" checked={newCountry} onChange={(event) => setNewCountry(event.target.checked)} disabled={creating} />
          A cidade fica num país que ainda não está cadastrado
        </label>
      )}

      {newCountry && canFoundCountry ? (
        <div className="sm:col-span-2 grid gap-3 sm:grid-cols-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3">
          <p className="sm:col-span-2 text-xs text-amber-300">
            O país será cadastrado agora como{' '}
            <strong>{isAdmin ? `Colônia de ${countryLabel}` : 'Colônia do seu reino'}</strong>, administrada pelo Conselho da Metrópole (Art. 2º e 3º de
            Colônias e Metrópoles). Só reino pleno é Metrópole: se o escolhido for Colônia, vale a Metrópole dele. Busque a cidade para preencher país e coordenadas, ou digite à mão.
          </p>
          <WorldCitySearch excludeCountries={registeredCodes} onPick={pickWorldCity} disabled={creating} />
          <input type="text" maxLength={2} placeholder="Código (ex.: AR)" aria-label="Código do país" value={newCode}
            onChange={(event) => setNewCode(event.target.value.toUpperCase())} disabled={creating} className={`${inputClass} font-mono uppercase`} />
          <input type="text" maxLength={60} placeholder="Nome do país (ex.: Argentina)" aria-label="Nome do país" value={newCountryName}
            onChange={(event) => setNewCountryName(event.target.value)} disabled={creating} className={inputClass} />
          <input type="text" maxLength={80} placeholder="Cidade (ex.: Buenos Aires)" aria-label="Cidade" value={newCityName}
            onChange={(event) => { setNewCityName(event.target.value); if (!name.trim()) setName(event.target.value); }} disabled={creating} className={`${inputClass} sm:col-span-2`} />
          <input type="text" inputMode="decimal" placeholder="Latitude (ex.: -34.6037)" aria-label="Latitude" value={newLat}
            onChange={(event) => setNewLat(event.target.value)} disabled={creating} className={inputClass} />
          <input type="text" inputMode="decimal" placeholder="Longitude (ex.: -58.3816)" aria-label="Longitude" value={newLng}
            onChange={(event) => setNewLng(event.target.value)} disabled={creating} className={inputClass} />
        </div>
      ) : (
        <CityPicker
          label="Cidade"
          countryCode={effectiveCountry}
          value={city}
          onChange={(next) => {
            setCity(next);
            if (next && !name.trim()) setName(next.name);
          }}
          disabled={creating}
        />
      )}

      <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Nome da Polis (ex: São Paulo)"
          aria-label="Nome da Polis"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={creating}
          className={`${inputClass} w-full sm:flex-1`}
        />
        <button
          type="submit"
          disabled={creating}
          className="bg-red-600 hover:bg-red-500 disabled:opacity-50 h-11 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar'}
        </button>
      </div>
    </form>
  );
}
