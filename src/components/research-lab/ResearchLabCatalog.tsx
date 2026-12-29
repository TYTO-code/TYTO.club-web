import { useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Star } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { RESEARCH_LAB_TEXT } from '../../content/researchLab';
import { toggleFavorite, useResearchLab } from '../../hooks/useResearchLab';
import {
  CATALOG_CATEGORY_ORDER, countByCategory, filterCatalog, isCatalogCategory, toolPath,
  type CatalogCategoryId, type CatalogEntry,
} from '../../utils/researchLabCatalog';
import { CATEGORY_ICONS } from './researchLabIcons';
import { DEV_TOOL_COMPONENTS } from './researchLabDevTools';
import { DEV_PREFIX } from '../../utils/researchLabCatalog';
import './ResearchLabCatalog.css';

interface Props {
  catalog: CatalogEntry[];
}

function entryIcon(entry: CatalogEntry) {
  if (entry.category === 'dev') return DEV_TOOL_COMPONENTS[entry.id.slice(DEV_PREFIX.length)]?.icon ?? CATEGORY_ICONS.dev;
  return CATEGORY_ICONS[entry.category];
}

export default function ResearchLabCatalog({ catalog }: Props) {
  const { locale } = useTranslation();
  const tx = RESEARCH_LAB_TEXT[locale];
  const data = useResearchLab();
  const [params, setParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const query = params.get('q') ?? '';
  const rawCat = params.get('c');
  const category: CatalogCategoryId | 'all' | 'favorites' =
    rawCat === 'favorites' ? 'favorites' : isCatalogCategory(rawCat) ? rawCat : 'all';

  const update = (next: { q?: string; c?: string }) => {
    const p = new URLSearchParams(params);
    if (next.q !== undefined) {
      if (next.q) p.set('q', next.q);
      else p.delete('q');
    }
    if (next.c !== undefined) {
      if (next.c && next.c !== 'all') p.set('c', next.c);
      else p.delete('c');
    }
    setParams(p, { replace: true });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const counts = useMemo(() => countByCategory(catalog), [catalog]);
  const results = useMemo(
    () => filterCatalog(catalog, { query, category, favorites: data.favorites }),
    [catalog, query, category, data.favorites],
  );
  const recents = useMemo(() => {
    const byId = new Map(catalog.map((e) => [e.id, e]));
    return data.recentToolIds.map((id) => byId.get(id)).filter((e): e is CatalogEntry => Boolean(e)).slice(0, 4);
  }, [catalog, data.recentToolIds]);

  const grouped = query.trim() === '' && category === 'all';
  const showRecents = query.trim() === '' && category === 'all' && recents.length > 0;

  const renderCard = (entry: CatalogEntry) => {
    const Icon = entryIcon(entry);
    const fav = data.favorites.includes(entry.id);
    const sub = entry.category === 'dev' || entry.category === 'mylab' ? tx.categories[entry.category].label : entry.subcategory;
    return (
      <li key={entry.id} className={`rl-card cmd-card${entry.available ? '' : ' rl-card--soon'}`}>
        <div className="rl-card__top">
          <span className="rl-card__icon text-violet-300 bg-violet-500/10"><Icon size={18} aria-hidden /></span>
          <button
            type="button"
            className={`rl-card__star ${fav ? 'text-amber-500' : 'text-slate-500'}`}
            onClick={() => toggleFavorite(entry.id)}
            aria-pressed={fav}
            aria-label={fav ? tx.removeFavorite : tx.addFavorite}
          >
            <Star size={15} fill={fav ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>
        {entry.available ? (
          <Link to={toolPath(entry.id)} className="rl-card__name rl-card__link text-white">{entry.name}</Link>
        ) : (
          <span className="rl-card__name text-white">{entry.name} <span className="rl-card__tag text-slate-500 bg-white/5">{tx.soon}</span></span>
        )}
        <p className="rl-card__desc text-slate-400">{entry.description}</p>
        {sub && <span className="rl-card__sub text-slate-500 bg-white/5">{sub}</span>}
      </li>
    );
  };

  const renderGroup = (cat: CatalogCategoryId) => {
    const items = results.filter((e) => e.category === cat);
    if (items.length === 0) return null;
    const Icon = CATEGORY_ICONS[cat];
    return (
      <section key={cat} className="rl-group" aria-labelledby={`rl-g-${cat}`}>
        <h2 id={`rl-g-${cat}`} className="rl-group__title">
          <Icon size={15} aria-hidden /> {tx.categories[cat].label}
          <span className="rl-group__count">{tx.toolsCount(items.length)}</span>
        </h2>
        <p className="rl-group__desc">{tx.categories[cat].description}</p>
        <ul className="rl-grid">{items.map(renderCard)}</ul>
      </section>
    );
  };

  return (
    <div className="rl-catalog">
      <header className="rl-head">
        <p className="rl-head__kicker">{tx.kicker}</p>
        <h1 className="rl-head__title">{tx.title}</h1>
        <p className="rl-head__lead">{tx.lead(catalog.length)}</p>
      </header>

      <label className="rl-search cmd-card">
        <Search size={18} aria-hidden />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => update({ q: e.target.value })}
          placeholder={tx.searchPlaceholder}
          aria-label={tx.searchLabel}
        />
        <kbd className="rl-search__key" aria-hidden>/</kbd>
      </label>

      <nav className="rl-chips" aria-label={tx.kicker}>
        {(['all', 'favorites', ...CATALOG_CATEGORY_ORDER] as const).map((c) => {
          const label = c === 'all' ? tx.all : c === 'favorites' ? `★ ${tx.favorites}` : tx.categories[c].label;
          const n = c === 'all' ? catalog.length : c === 'favorites' ? data.favorites.length : counts[c];
          return (
            <button
              key={c}
              type="button"
              className={`rl-chip${category === c ? ' rl-chip--on' : ''}`}
              aria-pressed={category === c}
              onClick={() => update({ c })}
            >
              {label} <span className="rl-chip__n">{n}</span>
            </button>
          );
        })}
      </nav>

      {showRecents && (
        <section className="rl-group" aria-labelledby="rl-recents">
          <h2 id="rl-recents" className="rl-group__title">{tx.recents}</h2>
          <ul className="rl-grid">{recents.map(renderCard)}</ul>
        </section>
      )}

      {results.length === 0 ? (
        <p className="rl-empty cmd-card">
          {category === 'favorites' && !query ? tx.noFavorites : tx.noResults(query)}
        </p>
      ) : grouped ? (
        CATALOG_CATEGORY_ORDER.map(renderGroup)
      ) : (
        <ul className="rl-grid">{results.map(renderCard)}</ul>
      )}
    </div>
  );
}

