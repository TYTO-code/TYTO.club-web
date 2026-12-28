import { useCallback, useEffect, useState } from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { SALES_ASSISTANT_CONTENT } from '../../content/salesAssistant';
import { useTranslation } from '../../hooks/useTranslation';
import { getSalesAssistant, setSalesAssistant } from '../../services/salesAssistantService';
import { isWaitingOnServer, type AssistantView } from '../../utils/salesAssistant';
import './SalesAssistantSwitch.css';

/**
 * Botão do Rex para ligar e desligar o assistente (IA) de vendas da Atena. Desligado, o atendimento segue mecânico.
 * Quem pode ligar é decidido pela API (relê o cargo); aqui só se mostra o estado e se chama o PUT.
 */
export default function SalesAssistantSwitch() {
  const { locale } = useTranslation();
  const c = SALES_ASSISTANT_CONTENT[locale] ?? SALES_ASSISTANT_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [view, setView] = useState<AssistantView | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setView(await getSalesAssistant());
    } catch (error) {
      console.error('Erro ao carregar o assistente de vendas:', error);
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    }
  }, [showAlert, c.loadError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle() {
    if (!view) return;
    setBusy(true);
    try {
      const next = await setSalesAssistant(!view.enabled);
      setView(next);
      showAlert(next.enabled ? c.savedOn : c.savedOff, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sales-assistant" data-tutorial="sales-assistant">
      <h4 className="sales-assistant__title">
        <Bot className="w-4 h-4 text-cyan-400" />
        {c.title}
      </h4>
      <p className="sales-assistant__hint">{c.intro}</p>
      {!view ? (
        <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
      ) : (
        <>
          <div className="sales-assistant__row">
            <span className={`sales-assistant__badge ${view.enabled ? 'sales-assistant__badge--on' : 'sales-assistant__badge--off'}`}>
              {view.enabled ? c.on : c.off}
            </span>
            <span className="sales-assistant__hint">{view.effective === 'llm' ? c.stateOn : c.stateOff}</span>
          </div>
          {isWaitingOnServer(view) && <p className="sales-assistant__warn">{c.waitingServer}</p>}
          {view.canToggle ? (
            <div className="sales-assistant__row">
              <button type="button" className="sales-assistant__btn" disabled={busy} onClick={() => void toggle()}>
                {busy && <Loader2 className="w-3 h-3 animate-spin" />}
                {view.enabled ? c.turnOff : c.turnOn}
              </button>
            </div>
          ) : (
            <p className="sales-assistant__hint">{c.readOnly}</p>
          )}
          {view.updatedByName && (
            <p className="sales-assistant__hint">
              {c.by} {view.updatedByName}
            </p>
          )}
        </>
      )}
    </section>
  );
}
