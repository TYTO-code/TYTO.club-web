import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { PAPEL_PENDULO_TEXTOS } from '../content/papelPendulo';
import { useTranslation } from '../hooks/useTranslation';
import { assinarStatusPapel, pedirPermissaoPapel, statusPapel, usarPapelPendulo } from '../services/papelPenduloSensor';
import './PapelPendulo.css';

interface PapelPenduloProps {
  children: ReactNode;
  /** Classes do invólucro (ex.: a inclinação fixa de cada papel do mural). */
  className?: string;
  /** Mostra o pino vermelho (o balanço é em torno dele). Padrão: sim. */
  pino?: boolean;
}

/**
 * Papel preso por um pino que se inclina quando o celular rola para o lado, como se a gravidade o puxasse.
 * Só aparece no Tema Medieval e só com sensor de movimento; sem ele (ou com "reduzir movimento") o papel
 * fica parado. O sensor e a física são únicos para a página (`papelPenduloSensor`).
 */
export default function PapelPendulo({ children, className = '', pino = true }: PapelPenduloProps) {
  useEffect(() => usarPapelPendulo(), []);
  return (
    <div className={`papel-pendulo ${pino ? 'papel-pendulo--pino' : ''} ${className}`.trim()}>
      {pino && <span className="papel-pendulo__pino" aria-hidden="true" />}
      {children}
    </div>
  );
}

/** Botão para ligar o balanço no iOS (o navegador exige um toque); some onde não é preciso. */
export function PapelPenduloAtivar() {
  const status = useSyncExternalStore(assinarStatusPapel, statusPapel, () => 'inativo' as const);
  const { locale } = useTranslation();
  if (status !== 'precisa-permissao') return null;
  const texto = PAPEL_PENDULO_TEXTOS[locale];
  return (
    <button type="button" className="papel-pendulo-ativar" title={texto.dica} onClick={() => void pedirPermissaoPapel()}>
      {texto.ativar}
    </button>
  );
}
