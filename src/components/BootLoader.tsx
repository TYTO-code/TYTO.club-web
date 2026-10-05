import { useEffect, useState } from 'react';

/**
 * Tela de abertura (autenticação/sincronização inicial). Usa as mesmas classes `boot-*` do splash
 * que o `index.html` mostra antes do JS carregar — o CSS mora lá, de propósito: o splash precisa
 * aparecer sem depender do bundle, e assim a troca para este componente é imperceptível.
 * `prefers-reduced-motion` desliga as animações (ver o `<style>` do `index.html`).
 */
const ETAPAS = ['Iniciando', 'Autenticando', 'Sincronizando', 'Carregando seu painel'];

export default function BootLoader({ etapas = ETAPAS }: { etapas?: string[] }) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    if (etapas.length < 2) return;
    const timer = window.setInterval(
      () => setIndice((atual) => Math.min(atual + 1, etapas.length - 1)),
      1400,
    );
    return () => window.clearInterval(timer);
  }, [etapas.length]);

  return (
    <div className="boot-screen" role="status" aria-live="polite">
      <div className="boot-core">
        <svg className="boot-ring boot-ring--outer" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth=".6" strokeDasharray="2 3" />
          <path d="M50 2 A48 48 0 0 1 98 50" fill="none" stroke="#8c04ec" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <svg className="boot-ring boot-ring--mid" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth=".6" />
          <path d="M2 50 A48 48 0 0 1 50 2" fill="none" stroke="#c084fc" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M98 50 A48 48 0 0 1 50 98" fill="none" stroke="#c084fc" strokeWidth="1.2" strokeLinecap="round" opacity=".6" />
        </svg>
        <svg className="boot-ring boot-ring--inner" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 4 A46 46 0 0 1 96 50" fill="none" stroke="#e9d5ff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <img className="boot-logo" src="/logocirculo2.webp" alt="" width={56} height={56} />
        <span className="boot-scan" />
      </div>
      <p className="boot-label">{etapas[indice]}</p>
      <div className="boot-bar">
        <span />
      </div>
    </div>
  );
}
