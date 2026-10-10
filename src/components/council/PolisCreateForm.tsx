import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import CityPicker from '../map/CityPicker';
import { createPolis } from '../../services/polisService';
import { COUNTRY_OPTIONS } from '../../constants/countries';
import type { City } from '../../utils/cities';
import { useAlertModal } from '../AlertModalProvider';

interface PolisCreateFormProps {
  /** Admin escolhe o país; Conselheiro cria só no próprio reino (`fixedCountry`). */
  isAdmin: boolean;
  fixedCountry?: string;
  defaultCountry?: string;
  /** Avisa o painel de qual país está valendo (para o aviso de Colônia). */
  onCountryChange?: (countryCode: string) => void;
}

const inputClass =
  'bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50';

/**
 * Criação de Pólis. A Pólis é uma **cidade**: o Conselheiro escolhe a cidade (com busca) e o mapa
 * a coloca no ponto exato. O nome sugerido é o da cidade, mas pode ser trocado.
 */
export default function PolisCreateForm({ isAdmin, fixedCountry, defaultCountry = 'BR', onCountryChange }: PolisCreateFormProps) {
  const { showAlert } = useAlertModal();
  const [name, setName] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const [city, setCity] = useState<City | null>(null);
  const [creating, setCreating] = useState(false);

  const effectiveCountry = isAdmin ? country : (fixedCountry ?? country);
  const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === effectiveCountry)?.label ?? effectiveCountry;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert('Informe o nome da Polis.', { type: 'warning' });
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
        <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">País</span>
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

      <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Nome da Polis (ex: São Paulo)"
          aria-label="Nome da Polis"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={creating}
          className={`${inputClass} flex-1`}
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
