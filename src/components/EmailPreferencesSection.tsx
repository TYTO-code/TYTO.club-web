import { useEffect, useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import {
  getEmailPreferences,
  updateEmailPreference,
  type EmailPreference,
} from '../services/emailService';

/**
 * Preferências de e-mail do membro. Rótulos, descrições e valores vêm da
 * API de e-mails — aqui só renderizamos e mandamos a mudança de volta.
 */
export default function EmailPreferencesSection() {
  const [preferences, setPreferences] = useState<EmailPreference[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getEmailPreferences()
      .then((data) => {
        if (!cancelled) setPreferences(data.preferences);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar as preferências de e-mail.');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (preference: EmailPreference) => {
    setSavingKey(preference.key);
    setError(null);

    try {
      const data = await updateEmailPreference(preference.key, !preference.enabled);
      setPreferences(data.preferences);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Não foi possível salvar a preferência.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block ml-0.5">E-mails</label>

      {preferences === null && !error && (
        <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
          <Loader2 size={14} className="animate-spin" />
          Carregando preferências...
        </div>
      )}

      {preferences?.map((preference) => (
        <label
          key={preference.key}
          className="flex items-start gap-3 bg-black/40 border border-white/5 rounded-lg px-3 py-2.5 cursor-pointer hover:border-purple-500/30 transition-colors"
        >
          <input
            type="checkbox"
            checked={preference.enabled}
            disabled={savingKey !== null}
            onChange={() => toggle(preference)}
            className="mt-0.5 h-4 w-4 accent-purple-500 cursor-pointer disabled:opacity-50"
          />
          <span className="flex-1">
            <span className="flex items-center gap-2 text-sm text-white font-bold">
              <Mail size={14} className="text-slate-400" />
              {preference.label}
              {savingKey === preference.key && <Loader2 size={12} className="animate-spin text-slate-400" />}
            </span>
            <span className="block mt-0.5 text-[10px] text-slate-500">{preference.description}</span>
          </span>
        </label>
      ))}

      {error && <p className="text-[10px] text-rose-400 ml-0.5">{error}</p>}
    </div>
  );
}
