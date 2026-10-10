import { useEffect, useId, useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { loadCities, searchCities, type City } from '../../utils/cities';

interface CityPickerProps {
  label: string;
  countryCode: string;
  value: City | null;
  onChange: (city: City | null) => void;
  disabled?: boolean;
}

const peopleFormat = new Intl.NumberFormat('pt-BR');

/**
 * Escolha de cidade com busca (combobox acessível), para localizar uma Pólis no mapa. As cidades do país
 * carregam sob demanda. Setas ↑↓ navegam, Enter escolhe, Esc fecha; a busca ignora acento e caixa.
 */
export default function CityPicker({ label, countryCode, value, onChange, disabled = false }: CityPickerProps) {
  const id = useId();
  const listId = `${id}-list`;
  // Resultado do carregamento junto com o país a que ele pertence: trocar de país volta ao "carregando"
  // sem precisar de setState síncrono no efeito.
  const [loaded, setLoaded] = useState<{ country: string; list: City[] | null }>({ country: '', list: null });
  const cities = loaded.country === countryCode ? loaded.list : null;
  const failed = loaded.country === countryCode && loaded.list === null;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadCities(countryCode)
      .then((list) => {
        if (!cancelled) setLoaded({ country: countryCode, list });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ country: countryCode, list: null });
      });
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  const results = useMemo(() => (cities ? searchCities(cities, query, 8) : []), [cities, query]);

  const choose = (city: City) => {
    onChange(city);
    setQuery('');
    setOpen(false);
  };

  if (value) {
    return (
      <div>
        <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">{label}</span>
        <div className="flex items-center gap-3 h-11 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3">
          <MapPin className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">{value.name}</span>
          <span className="hidden sm:block font-mono text-[11px] text-slate-500 tabular-nums">
            {value.lat.toFixed(2)}, {value.lng.toFixed(2)}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            aria-label={`Trocar cidade (${value.name})`}
            className="shrink-0 w-7 h-7 rounded-md text-slate-500 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="relative">
      <div className="flex items-center h-11 rounded-lg border border-white/10 bg-black/50 focus-within:border-red-500/50 transition-colors">
        <Search aria-hidden="true" className="w-4 h-4 mx-3 text-slate-500 shrink-0" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          disabled={disabled || !cities}
          placeholder={failed ? 'Não foi possível carregar as cidades' : cities ? 'Buscar a cidade da Pólis' : 'Carregando cidades…'}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, results.length - 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === 'Enter' && open && results[active]) {
              event.preventDefault();
              choose(results[active]);
            } else if (event.key === 'Escape') {
              setOpen(false);
            }
          }}
          className="flex-1 min-w-0 h-full bg-transparent pr-3 text-sm text-white outline-none focus-visible:outline-none placeholder:text-slate-600 disabled:opacity-50"
        />
      </div>

      {open && cities && (
        <ul id={listId} role="listbox" aria-label="Cidades" className="absolute z-50 left-0 right-0 top-full mt-1 max-h-60 overflow-y-auto cmd-card shadow-xl shadow-black/50">
          {results.length === 0 ? (
            <li role="option" aria-selected="false" aria-disabled="true" className="px-3 py-3 text-sm text-slate-500">
              Nenhuma cidade encontrada neste país
            </li>
          ) : (
            results.map((city, index) => (
              <li
                key={`${index}-${city.name}-${city.lat}`}
                id={`${id}-opt-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(city);
                }}
                onMouseEnter={() => setActive(index)}
                className={`flex items-center justify-between gap-3 px-3 py-2 cursor-pointer ${index === active ? 'bg-white/10' : ''}`}
              >
                <span className="truncate text-sm text-slate-100">{city.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">{peopleFormat.format(city.population)} hab.</span>
              </li>
            ))
          )}
        </ul>
      )}
      </div>
      <p className="mt-1 text-[10px] text-slate-600">Cidades com 30 mil habitantes ou mais · dados: GeoNames (CC BY 4.0)</p>
    </div>
  );
}
