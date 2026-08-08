import { AlertTriangle, ShieldCheck } from 'lucide-react';
import AlertCard from '../shared/AlertCard';
import type { MonetaryAlert } from '../../utils/monetaryAlerts';

interface CriticalAlertsCenterProps {
  alerts: MonetaryAlert[];
}

export default function CriticalAlertsCenter({ alerts }: CriticalAlertsCenterProps) {
  return (
    <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
      <div className="flex items-center gap-2 mb-1">
        <AlertTriangle className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold text-white">Centro de Alertas Críticos</h3>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        Escassez do teto, ritmo de emissão e déficit de liquidez — exigem ação da Diretoria Monetária.
      </p>

      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 justify-center py-8 text-slate-500 font-mono text-xs uppercase tracking-widest">
          <ShieldCheck className="w-4 h-4" /> Nenhum alerta ativo no momento.
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <AlertCard key={alert.id} severity={alert.severity} icon={AlertTriangle} title={alert.title} message={alert.message} />
          ))}
        </div>
      )}
    </div>
  );
}
