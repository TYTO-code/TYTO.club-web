'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, XCircle, X } from 'lucide-react';
import { playSound } from '../audio/soundManager';

type AlertType = 'info' | 'success' | 'error' | 'warning';
type ConfirmTone = 'default' | 'danger';

interface AlertOptions {
  title?: string;
  type?: AlertType;
}

interface ConfirmOptions {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

interface AlertState extends Required<Pick<AlertOptions, 'type'>> {
  message: string;
  title?: string;
}

interface ConfirmState {
  message: string;
  title?: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: ConfirmTone;
  resolve: (value: boolean) => void;
}

interface AlertModalContextValue {
  showAlert: (message: string, options?: AlertOptions) => void;
  showConfirm: (message: string, options?: ConfirmOptions) => Promise<boolean>;
}

const AlertModalContext = createContext<AlertModalContextValue | undefined>(undefined);

const TYPE_META: Record<AlertType, { icon: React.ReactElement; border: string; iconColor: string; glow: string }> = {
  info: { icon: <Info className="h-5 w-5" />, border: 'border-cyan-500/30', iconColor: 'text-cyan-400', glow: 'bg-cyan-500/10' },
  success: { icon: <CheckCircle2 className="h-5 w-5" />, border: 'border-emerald-500/30', iconColor: 'text-emerald-400', glow: 'bg-emerald-500/10' },
  error: { icon: <XCircle className="h-5 w-5" />, border: 'border-rose-500/30', iconColor: 'text-rose-400', glow: 'bg-rose-500/10' },
  warning: { icon: <AlertTriangle className="h-5 w-5" />, border: 'border-amber-500/30', iconColor: 'text-amber-400', glow: 'bg-amber-500/10' },
};

function AlertDialog({ state, onClose }: { state: AlertState; onClose: () => void }) {
  const meta = TYPE_META[state.type];

  return createPortal(
    <div
      data-sound-silent className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        key={`${state.type}:${state.title ?? ''}:${state.message}`}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-2xl border ${meta.border} bg-tyto-panel/95 shadow-2xl overflow-hidden ${state.type === 'error' ? 'glitch-flash' : ''}`}
      >
        <div className="flex items-start gap-3 p-5">
          <div className={`shrink-0 p-2 rounded-xl border ${meta.border} ${meta.glow} ${meta.iconColor}`}>
            {meta.icon}
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            {state.title && <p className="text-sm font-bold text-white mb-1">{state.title}</p>}
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{state.message}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="shrink-0 p-1 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-200 transition-colors"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function ConfirmDialog({ state, onResolve }: { state: ConfirmState; onResolve: (value: boolean) => void }) {
  const isDanger = state.tone === 'danger';

  return createPortal(
    <div
      data-sound-silent className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={() => onResolve(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-2xl border ${isDanger ? 'border-rose-500/30' : 'border-cyan-500/30'} bg-tyto-panel/95 shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start gap-3 p-5">
          <div className={`shrink-0 p-2 rounded-xl border ${isDanger ? 'border-rose-500/30 bg-rose-500/10 text-rose-400' : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            {state.title && <p className="text-sm font-bold text-white mb-1">{state.title}</p>}
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{state.message}</p>
          </div>
        </div>

        <div className="border-t border-white/10 p-3 flex gap-2">
          <button
            type="button"
            onClick={() => onResolve(false)}
            className="flex-1 py-2.5 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            {state.cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onResolve(true)}
            autoFocus
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors ${
              isDanger ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-cyan-600 hover:bg-cyan-500 text-white'
            }`}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function AlertModalProvider({ children }: { children: React.ReactNode }) {
  const [alertState, setAlertState] = useState<AlertState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const showAlert = useCallback((message: string, options?: AlertOptions) => {
    const type = options?.type || 'info';
    playSound(type === 'success' ? 'success' : type === 'error' ? 'error' : type === 'warning' ? 'warning' : 'notify');
    setAlertState({ message, title: options?.title, type });
  }, []);

  const showConfirm = useCallback((message: string, options?: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({
        message,
        title: options?.title,
        confirmLabel: options?.confirmLabel || 'Confirmar',
        cancelLabel: options?.cancelLabel || 'Cancelar',
        tone: options?.tone || 'default',
        resolve,
      });
    });
  }, []);

  const closeAlert = useCallback(() => setAlertState(null), []);

  const resolveConfirm = useCallback(
    (value: boolean) => {
      confirmState?.resolve(value);
      setConfirmState(null);
    },
    [confirmState]
  );

  return (
    <AlertModalContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      {alertState && <AlertDialog state={alertState} onClose={closeAlert} />}
      {confirmState && <ConfirmDialog state={confirmState} onResolve={resolveConfirm} />}
    </AlertModalContext.Provider>
  );
}

export function useAlertModal(): AlertModalContextValue {
  const context = useContext(AlertModalContext);

  if (!context) {
    throw new Error('useAlertModal deve ser usado dentro de um AlertModalProvider.');
  }

  return context;
}
