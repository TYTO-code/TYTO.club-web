import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, Trash2, AlertTriangle, Info, CheckCircle2, Sparkles } from 'lucide-react';
import type { AppNotification, NotificationType } from '../hooks/useNotifications';

interface NotificationsPanelProps {
  notifications: AppNotification[];
  isOpen: boolean;
  onToggle: () => void;
  onMarkAllAsRead: () => Promise<void>;
  onClearNotification: (notificationId: string) => Promise<void>;
  onRemoveNotification: (notificationId: string) => Promise<void>;
  unreadCount: number;
}

const typeStyles: Record<NotificationType, { dot: string; icon: React.ReactElement }> = {
  critical: {
    dot: 'bg-rose-500',
    icon: <AlertTriangle className="h-4 w-4 text-rose-400" />,
  },
  alert: {
    dot: 'bg-amber-500',
    icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
  },
  success: {
    dot: 'bg-emerald-400',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
  },
  info: {
    dot: 'bg-cyan-400',
    icon: <Info className="h-4 w-4 text-cyan-400" />,
  },
};

export default function NotificationsPanel({
  notifications,
  isOpen,
  onToggle,
  onMarkAllAsRead,
  onClearNotification,
  onRemoveNotification,
  unreadCount,
}: NotificationsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleNotifications = useMemo(() => notifications.slice(0, 5), [notifications]);

  const handleClear = async (notificationId: string) => {
    setBusyId(notificationId);
    try {
      await onClearNotification(notificationId);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (notificationId: string) => {
    setBusyId(notificationId);
    try {
      await onRemoveNotification(notificationId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="relative p-2 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 transition-all"
      >
        <Bell className="w-4 h-4 text-slate-400" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[1.1rem] h-4 px-1 rounded-full bg-rose-500/90 text-[10px] font-black text-white flex items-center justify-center animate-pulse border border-white/10">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-cyan-500/20 bg-[#090d1f]/95 backdrop-blur-md shadow-2xl shadow-cyan-950/30 z-30 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-slate-200">CENTRAL DE ALERTAS</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{unreadCount} pendentes</span>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {visibleNotifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-[10px] font-mono text-slate-600 uppercase leading-6">
                SISTEMA OPERACIONAL LIMPO. NENHUM ALERTA EM PARALELO.
              </div>
            ) : (
              visibleNotifications.map((notification) => {
                const style = typeStyles[notification.type] || typeStyles.info;
                return (
                  <div key={notification.id} className="px-4 py-3 border-b border-white/5 last:border-none hover:bg-white/5 transition-colors">
                    <div className="flex gap-3">
                      <div className={`mt-0.5 h-2.5 w-2.5 rounded-full ${style.dot}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {style.icon}
                            <p className="text-sm font-semibold text-slate-100">{notification.title}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemove(notification.id)}
                            className="text-slate-500 hover:text-rose-400 transition-colors"
                            aria-label="Remover notificação"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-5">{notification.message}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-500">
                            {notification.createdAt && typeof notification.createdAt === 'object' && 'toDate' in notification.createdAt && notification.createdAt.toDate
                              ? notification.createdAt.toDate().toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })
                              : 'Agora'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleClear(notification.id)}
                            disabled={busyId === notification.id}
                            className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            {busyId === notification.id ? '...' : 'Marcar lida'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-white/5 bg-slate-950/40 px-3 py-3">
            <button
              type="button"
              onClick={onMarkAllAsRead}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-[11px] font-mono uppercase tracking-[0.25em] text-cyan-300 transition hover:bg-cyan-500/20"
            >
              <CheckCheck className="h-4 w-4" />
              Marcar todas como lidas
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
