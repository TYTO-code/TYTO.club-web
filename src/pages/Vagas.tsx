'use client'

import { useState } from 'react';
import Navbars from '../components/navbars.tsx';
import { useVagas } from '../hooks/useVagas';
import { useTranslation } from '../hooks/useTranslation';
import type { Vaga } from '../types/vaga';
import {
  Briefcase,
  Loader2,
  MapPin,
  Layers,
  BadgeCheck,
  Mail,
  X,
  CheckCircle2,
} from 'lucide-react';

export default function VagasPage() {
  const { t } = useTranslation();
  const { vagas, loading, error, refreshVagas } = useVagas();
  const [selectedVaga, setSelectedVaga] = useState<Vaga | null>(null);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-5xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(6,180,212,0.1)]">
              <Briefcase className="w-8 h-8 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                {t.vagas.title}
              </h1>
              <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                {t.vagas.subtitle}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="w-full py-24 flex flex-col items-center justify-center text-cyan-400 font-mono gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm uppercase tracking-widest">{t.vagas.loading}</p>
            </div>
          ) : error ? (
            <div className="p-10 text-center rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-400 font-mono">
              <p>{error || t.vagas.error}</p>
              <button
                type="button"
                onClick={() => void refreshVagas()}
                className="mt-4 rounded-lg border border-rose-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-rose-500/10"
              >
                {t.vagas.tryAgain}
              </button>
            </div>
          ) : vagas.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-dashed border-white/10 text-slate-500 font-mono text-sm">
              {t.vagas.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vagas.map((vaga) => {
                const isClosed = vaga.status === 'closed';

                return (
                  <button
                    key={vaga.id}
                    onClick={() => setSelectedVaga(vaga)}
                    className={`text-left p-5 rounded-xl border transition-all group relative overflow-hidden ${
                      isClosed
                        ? 'bg-black/20 border-white/5 opacity-60'
                        : 'bg-white/5 border-white/10 hover:border-cyan-500/50 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
                        {vaga.title}
                      </h3>
                      <span
                        className={`shrink-0 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md border ${
                          isClosed
                            ? 'text-slate-500 bg-white/5 border-white/10'
                            : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                        }`}
                      >
                        {isClosed ? t.vagas.closed : t.vagas.open}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 mb-4">{vaga.description}</p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500">
                      {vaga.department && (
                        <span className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" /> {vaga.department}
                        </span>
                      )}
                      {vaga.level && (
                        <span className="flex items-center gap-1.5">
                          <BadgeCheck className="w-3.5 h-3.5" /> {vaga.level}
                        </span>
                      )}
                      {vaga.location && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" /> {vaga.location}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {selectedVaga && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedVaga(null)}
        >
          <div
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-[#0a0a0a] border border-white/10 rounded-2xl p-8 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedVaga(null)}
              aria-label="Fechar"
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <h2 className="text-2xl font-bold text-white leading-tight mb-1 pr-8">{selectedVaga.title}</h2>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 mb-6">
              {selectedVaga.department && <span>{t.vagas.department}: {selectedVaga.department}</span>}
              {selectedVaga.level && <span>{t.vagas.level}: {selectedVaga.level}</span>}
              {selectedVaga.location && <span>{t.vagas.location}: {selectedVaga.location}</span>}
              {selectedVaga.type && <span>{t.vagas.type}: {selectedVaga.type}</span>}
            </div>

            {selectedVaga.description && (
              <p className="text-slate-300 leading-relaxed font-light whitespace-pre-line mb-6">
                {selectedVaga.description}
              </p>
            )}

            {selectedVaga.requirements && selectedVaga.requirements.length > 0 && (
              <div className="mb-6">
                <h4 className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-3">
                  {t.vagas.requirements}
                </h4>
                <ul className="space-y-2">
                  {selectedVaga.requirements.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedVaga.benefits && selectedVaga.benefits.length > 0 && (
              <div className="mb-6">
                <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400 mb-3">
                  {t.vagas.benefits}
                </h4>
                <ul className="space-y-2">
                  {selectedVaga.benefits.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedVaga.status !== 'closed' && (selectedVaga.applyUrl || selectedVaga.contactEmail) && (
              <a
                href={selectedVaga.applyUrl ?? `mailto:${selectedVaga.contactEmail}`}
                target={selectedVaga.applyUrl ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-xl transition-all"
              >
                <Mail className="w-4 h-4" />
                {selectedVaga.applyUrl ? t.vagas.apply : t.vagas.contact}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
