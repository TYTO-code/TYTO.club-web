import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Plus, ShieldAlert, X } from 'lucide-react';
import { auth } from '../../services/firebase';
import { leadsService, LeadsApiError } from '../../services/leadsService';
import type { LeadProject, ProfileStatus, ProfileVersion } from '../../types/leads';
import { PROFILE_STATUS_LABEL } from '../../utils/leadsForm';
import ProfileForm from './ProfileForm';

const TONE: Record<ProfileStatus, string> = {
  rascunho: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  aprovada: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  ativa: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  arquivada: 'text-slate-400 border-white/10 bg-white/5',
  rejeitada: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
};

function DecisionBox({ version, onDone }: { version: ProfileVersion; onDone: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState<'aprovar' | 'rejeitar' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const decide = async (acao: 'aprovar' | 'rejeitar') => {
    setBusy(acao);
    setError(null);
    try {
      await leadsService.decide(version.nicho_id, version.versao, acao, motivo.trim());
      onDone();
    } catch (e) {
      setError(e instanceof LeadsApiError ? e.message : 'Não foi possível registrar a decisão.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
      <label className="block text-[10px] uppercase tracking-wider text-slate-500">
        Motivo da decisão (obrigatório, fica registrado)
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={500}
          className="mt-1 w-full bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-sm text-white outline-none normal-case tracking-normal"
        />
      </label>
      <div className="flex gap-2">
        <button type="button" onClick={() => decide('aprovar')} disabled={motivo.trim().length < 3 || busy !== null} className="inline-flex items-center gap-1.5 bg-emerald-600/80 hover:bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase text-white disabled:opacity-40">
          {busy === 'aprovar' ? <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" /> : <Check className="w-3.5 h-3.5" />} Aprovar
        </button>
        <button type="button" onClick={() => decide('rejeitar')} disabled={motivo.trim().length < 3 || busy !== null} className="inline-flex items-center gap-1.5 border border-rose-500/40 px-4 py-1.5 text-xs font-bold uppercase text-rose-300 hover:bg-rose-500/10 disabled:opacity-40">
          <X className="w-3.5 h-3.5" /> Rejeitar
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}

export default function ProfilesPanel({ project }: { project: LeadProject }) {
  const [versions, setVersions] = useState<ProfileVersion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [reload, setReload] = useState(0);
  const uid = auth.currentUser?.uid;

  useEffect(() => {
    let cancelled = false;
    leadsService
      .profiles(project.id)
      .then((v) => !cancelled && (setVersions(v), setError(null)))
      .catch((e) => !cancelled && (setVersions([]), setError(e instanceof LeadsApiError ? e.message : 'Não foi possível carregar os perfis.')));
    return () => {
      cancelled = true;
    };
  }, [project.id, reload]);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  if (creating) {
    return (
      <ProfileForm
        projectId={project.id}
        canManageCredentials
        onCancel={() => setCreating(false)}
        onDone={() => {
          setCreating(false);
          refresh();
        }}
      />
    );
  }

  return (
    <section aria-label="Perfis de busca" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400 max-w-xl">
          Um perfil descreve o tipo de empresa que você procura. Depois de aprovado, o sistema passa a buscar essas empresas na frequência escolhida.
        </p>
        <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-2 bg-[#8C04EC] hover:bg-[#9F1FF2] px-4 py-2 text-xs font-black uppercase tracking-widest text-white">
          <Plus className="w-4 h-4" /> Novo perfil
        </button>
      </div>

      {error && <p role="alert" className="cmd-card p-4 text-sm text-rose-300">{error}</p>}
      {versions === null && <div role="status" className="cmd-card p-6 text-xs text-slate-500">Carregando perfis…</div>}
      {versions?.length === 0 && !error && (
        <div className="cmd-card p-10 text-center text-xs text-slate-500">Este projeto ainda não tem perfis de busca. Crie o primeiro.</div>
      )}

      <ul className="space-y-3">
        {versions?.map((v) => {
          const mine = v.proposto_por === uid;
          return (
            <li key={`${v.nicho_id}-${v.versao}`} className="cmd-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-white">
                  {v.spec.nicho?.descricao || v.nicho_id} <span className="font-mono text-xs text-slate-500">v{v.versao}</span>
                </p>
                <span className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TONE[v.status]}`}>{PROFILE_STATUS_LABEL[v.status]}</span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                {v.spec.nicho?.setor_cnae?.join(' · ')} {v.spec.geografia?.ufs && `· ${v.spec.geografia.ufs.join(', ')}`}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Proposto em {new Date(v.proposta_em).toLocaleDateString('pt-BR')}
                {v.aprovada_por && ` · aprovado (${v.aprovada_como})`}
              </p>
              {v.status === 'rascunho' && v.sensivel && (
                <p className="mt-2 flex gap-1.5 text-[11px] text-amber-200">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Sensível ({v.motivos_sensivel.join('; ')}) — exige Conselheiro ou admin.
                </p>
              )}
              {v.status === 'rascunho' &&
                (mine ? (
                  <p className="mt-2 text-[11px] text-slate-500">Você propôs este perfil: peça a outra pessoa para aprová-lo.</p>
                ) : (
                  <DecisionBox version={v} onDone={refresh} />
                ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
