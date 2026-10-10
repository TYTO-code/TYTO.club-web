import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import CityPicker from '../map/CityPicker';
import { setPolisLocation } from '../../services/polisService';
import type { Polis } from '../../types/polis';
import { loadCities, suggestCity, type City } from '../../utils/cities';
import { useAlertModal } from '../AlertModalProvider';

/**
 * Cidade de uma Pólis na lista do painel: mostra o nome da cidade ou, se a Pólis ainda não tem localização
 * exata, o botão "localizar", que abre a busca de cidade e grava `lat`/`lng`.
 */
export default function PolisLocation({ polis }: { polis: Polis }) {
  const { showAlert } = useAlertModal();
  const [editing, setEditing] = useState(false);
  const [city, setCity] = useState<City | null>(null);
  const [saving, setSaving] = useState(false);
  const [suggestion, setSuggestion] = useState<City | null>(null);
  const located = Number.isFinite(polis.lat) && Number.isFinite(polis.lng);

  // Sugestão pelo nome da Pólis ("Pólis Lisboa" → Lisboa): só aparece como botão, nada é gravado sem confirmar.
  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    loadCities(polis.countryCode)
      .then((cities) => {
        if (!cancelled) setSuggestion(suggestCity(polis.name, cities));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [editing, polis.countryCode, polis.name]);

  const save = async () => {
    if (!city) return;
    setSaving(true);
    try {
      await setPolisLocation(polis.id, { cityName: city.name, lat: city.lat, lng: city.lng });
      showAlert(`${polis.name} agora está no mapa (${city.name}).`, { type: 'success' });
      setEditing(false);
      setCity(null);
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível salvar a cidade.', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <span className="flex flex-col gap-2 basis-full w-full sm:w-72 font-normal">
        <CityPicker label={`Cidade de ${polis.name}`} countryCode={polis.countryCode} value={city} onChange={setCity} disabled={saving} />
        {suggestion && !city && (
          <button type="button" onClick={() => setCity(suggestion)} className="text-left text-[11px] text-amber-300 underline decoration-dotted hover:text-amber-200">
            Sugestão pelo nome: {suggestion.name} — usar
          </button>
        )}
        <span className="flex gap-2">
          <button type="button" disabled={!city || saving} onClick={() => void save()} className="px-3 h-8 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-[10px] font-black uppercase tracking-widest">
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
          <button type="button" disabled={saving} onClick={() => setEditing(false)} className="px-3 h-8 rounded-md border border-white/10 text-slate-300 text-[10px] font-bold uppercase tracking-widest">
            Cancelar
          </button>
        </span>
      </span>
    );
  }

  return located ? (
    <span className="flex items-center gap-1 font-normal text-slate-400" title="Posição exata no mapa">
      <MapPin className="w-3 h-3 text-emerald-400" aria-hidden="true" /> {polis.cityName ?? 'no mapa'}
    </span>
  ) : (
    <button type="button" onClick={() => setEditing(true)} className="font-normal text-amber-300 underline decoration-dotted hover:text-amber-200">
      sem localização exata · localizar
    </button>
  );
}
