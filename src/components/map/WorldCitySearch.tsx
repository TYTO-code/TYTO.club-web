import { useEffect, useId, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { loadWorldCities, searchWorldCities, type WorldCity } from '../../utils/worldCities';
import { flagEmoji } from '../../utils/countryRegistry';

interface WorldCitySearchProps {
  /** Países já cadastrados: não aparecem (esses se escolhem na lista de países). */
  excludeCountries: string[];
  onPick: (city: WorldCity) => void;
  disabled?: boolean;
}

/**
 * Busca de cidade no mundo inteiro (combobox acessível), para o cadastro de país novo: escolher uma cidade
 * preenche país, código, cidade e coordenadas. Os dados ficam no site e carregam sob demanda — nada é
 * enviado a um geocodificador. Setas ↑↓ navegam, Enter escolhe, Esc fecha.
 */
export default function WorldCitySearch({ excludeCountries, onPick, disabled = false }: WorldCitySearchProps) {
  const id = useId();
  const listId = `${id}-list`;
  const [cities, setCities] = useState<WorldCity[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadWorldCities()
      .then((list) => { if (!cancelled) setCities(list); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  const results = useMemo(
    () => (cities ? searchWorldCities(cities, query, { limit: 8, exclude: excludeCountries }) : []),
    [cities, query, excludeCountries]
  );

  const choose = (city: WorldCity) => {
    onPick(city);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="sm:col-span-2">
      <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
        Buscar a cidade (preenche país e coordenadas)
      </label>
      <div className="relative">
        <div className="flex items-center h-11 rounded-lg border border-white/10 bg-black/50 focus-within:border-red-500/50 transition-colors">
          <Search aria-hidden="true" className="w-4 h-4 mx-3 text-slate-500 shrink-0" />
          <input
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open && query.trim().length >= 2}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
            autoComplete="off"
            disabled={disabled || !cities}
            placeholder={failed ? 'Não foi possível carregar as cidades — preencha à mão' : cities ? 'Ex.: Nova Délhi, Pequim, Tóquio' : 'Carregando cidades…'}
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

        {open && cities && query.trim().length >= 2 && (
          <ul id={listId} role="listbox" aria-label="Cidades" className="absolute z-50 left-0 right-0 top-full mt-1 max-h-72 overflow-y-auto cmd-card shadow-xl shadow-black/50">
            {results.length === 0 ? (
              <li role="option" aria-selected="false" aria-disabled="true" className="px-3 py-3 text-sm text-slate-500">
                Nenhuma cidade encontrada fora dos países já cadastrados — preencha os campos abaixo à mão
              </li>
            ) : (
              results.map((city, index) => (
                <li
                  key={`${city.countryCode}-${city.name}-${city.lat}`}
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
                  <span className="min-w-0 truncate text-sm text-slate-100">
                    {city.name}
                    <span className="text-slate-500"> · {flagEmoji(city.countryCode)} {city.countryName} ({city.countryCode})</span>
                  </span>
                  <span className="hidden sm:inline shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                    {city.lat.toFixed(2)}, {city.lng.toFixed(2)}
                  </span>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      <p className="mt-1 text-[10px] text-slate-600">Cidades com 100 mil habitantes ou mais e todas as capitais · dados: GeoNames (CC BY 4.0) · busca feita no seu navegador</p>
    </div>
  );
}
