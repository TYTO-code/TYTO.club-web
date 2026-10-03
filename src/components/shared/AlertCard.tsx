import type { LucideIcon } from 'lucide-react';

export type AlertCardSeverity = 'critical' | 'warning' | 'info';

interface AlertCardProps {
  severity: AlertCardSeverity;
  icon: LucideIcon;
  title: string;
  message: string;
}

const SEVERITY_STYLES: Record<AlertCardSeverity, { container: string; icon: string; title: string; message: string }> = {
  critical: {
    container: 'bg-rose-500/10 border-rose-500/30',
    icon: 'text-rose-400',
    title: 'text-rose-300',
    message: 'text-rose-200/80',
  },
  warning: {
    container: 'bg-amber-500/10 border-amber-500/30',
    icon: 'text-amber-400',
    title: 'text-amber-300',
    message: 'text-amber-200/80',
  },
  info: {
    container: 'bg-cyan-500/10 border-cyan-500/30',
    icon: 'text-cyan-400',
    title: 'text-cyan-300',
    message: 'text-cyan-200/80',
  },
};

/** Cartão de alerta institucional — extraído de `InstitutionalAlerts.tsx` pra ser compartilhado com o Centro de Alertas Críticos da CMT. */
export default function AlertCard({ severity, icon: Icon, title, message }: AlertCardProps) {
  const styles = SEVERITY_STYLES[severity];

  return (
    <div className={`relative overflow-hidden flex items-start gap-3 p-4 rounded-xl border ${styles.container}`}>
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${styles.icon}`} />
      <div>
        <p className={`text-sm font-bold uppercase tracking-wide ${styles.title}`}>{title}</p>
        <p className={`text-xs mt-1 ${styles.message}`}>{message}</p>
      </div>
      {severity === 'critical' && (
        // `SparkEffect` (components/SparkEffect.tsx) assume que faíscas caem por cima da página
        // inteira — desenhado pro rodapé fixo do Navbar, não pra um card inline (estufaria a altura
        // rolável da página). Aqui só o padrão de risco + pulso de opacidade contido, sem faíscas.
        <div className="hazard-stripes animate-pulse absolute inset-x-0 bottom-0 h-[3px]" />
      )}
    </div>
  );
}
