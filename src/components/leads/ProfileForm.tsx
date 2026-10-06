import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Loader2, Search, ShieldAlert } from 'lucide-react';
import { leadsService, LeadsApiError } from '../../services/leadsService';
import type { ProfileCatalogs, ProfilePreview, SourcePlan } from '../../types/leads';
import {
  buildSpec,
  CADENCIAS,
  emptyForm,
  filterCnae,
  toggle,
  validateForm,
  type ProfileFormState,
} from '../../utils/leadsForm';

const PAPEL_LABEL: Record<string, string> = {
  dono: 'Dono', socio: 'Sócio', gerente_compras: 'Gerente de compras', gerente_tecnico: 'Gerente técnico', setor: 'Setor / caixa geral',
};
const CANAL_LABEL: Record<string, string> = { email: 'E-mail', telefone: 'Telefone', whatsapp: 'WhatsApp', formulario: 'Formulário do site' };

const inputClass = 'w-full bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-sm text-white outline-none placeholder-slate-600';

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="cmd-card p-5 space-y-3">
      <legend className="sr-only">{title}</legend>
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-violet-300">{n}. {title}</p>
        {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function Chip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-bold border transition-colors disabled:opacity-40 ${
        on ? 'border-violet-400/60 bg-violet-500/15 text-violet-200' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

/** Uma API/credencial que o perfil pede: o agente só informa; líder/Conselheiro cadastra. */
function SourceCard({ source, canManage, onSaved }: { source: SourcePlan; canManage: boolean; onSaved: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await leadsService.saveCredential(source.id, id, values[id] ?? '');
      setValues((v) => ({ ...v, [id]: '' }));
      onSaved();
    } catch (e) {
      setError(e instanceof LeadsApiError ? e.message : 'Não foi possível salvar.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="border border-white/10 bg-black/30 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-white">{source.nome}</p>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${source.pronta ? 'text-emerald-300' : source.implementada ? 'text-amber-300' : 'text-rose-300'}`}>
          {source.pronta ? 'Pronta' : source.implementada ? 'Falta credencial' : 'Ainda não integrada'}
        </span>
      </div>
      {source.necessaria_por.length > 0 && (
        <p className="text-[11px] text-slate-500">Necessária para: {source.necessaria_por.join(', ')}</p>
      )}
      {!source.implementada && (
        <p className="text-[11px] text-amber-200/80 flex gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
          Procure esta fonte/API e cadastre abaixo. Mesmo cadastrada, ela só entra na coleta quando o time de desenvolvimento integrar o adaptador.
        </p>
      )}
      {source.requisitos.map((r) => (
        <div key={r.id} className="space-y-1">
          <p className="text-xs text-slate-300">
            {r.rotulo} {r.configurado && <CheckCircle2 className="inline w-3.5 h-3.5 text-emerald-400" aria-label="configurado" />}
          </p>
          <p className="text-[10px] text-slate-500">Onde obter: {r.onde_obter}</p>
          {r.tipo === 'credencial' && canManage && (
            <div className="flex gap-2">
              <input
                type="password"
                autoComplete="off"
                aria-label={`${r.rotulo} (nunca é exibido depois de salvo)`}
                placeholder={r.configurado ? 'Já configurada — digite para substituir' : 'Cole aqui'}
                value={values[r.id] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [r.id]: e.target.value }))}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => save(r.id)}
                disabled={!values[r.id] || busy !== null}
                className="shrink-0 inline-flex items-center gap-1 border border-violet-400/40 px-3 text-xs font-bold uppercase text-violet-200 disabled:opacity-40"
              >
                {busy === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" /> : <KeyRound className="w-3.5 h-3.5" />} Salvar
              </button>
            </div>
          )}
          {r.tipo === 'configuracao' && <p className="text-[10px] text-slate-600">Configurado pela infraestrutura, não aqui.</p>}
        </div>
      ))}
      {error && <p role="alert" className="text-[11px] text-rose-400">{error}</p>}
    </li>
  );
}

export default function ProfileForm({
  projectId,
  canManageCredentials,
  onDone,
  onCancel,
}: {
  projectId: string;
  canManageCredentials: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [catalogs, setCatalogs] = useState<ProfileCatalogs | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileFormState>(() => emptyForm(projectId));
  const [busca, setBusca] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [preview, setPreview] = useState<ProfilePreview | null>(null);
  const [busy, setBusy] = useState<'preview' | 'send' | null>(null);

  useEffect(() => {
    let cancelled = false;
    leadsService
      .catalogs()
      .then((c) => !cancelled && setCatalogs(c))
      .catch((e) => !cancelled && setCatalogError(e instanceof LeadsApiError ? e.message : 'Não foi possível carregar o formulário.'));
    return () => {
      cancelled = true;
    };
  }, []);

  const divisoes = useMemo(() => filterCnae(catalogs?.cnae.divisoes ?? [], busca), [catalogs, busca]);
  const set = <K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setPreview(null); // qualquer mudança invalida a prévia
  };

  const run = async (kind: 'preview' | 'send') => {
    const problems = validateForm(form);
    setErrors(problems);
    if (problems.length > 0) return;
    setBusy(kind);
    try {
      if (kind === 'preview') {
        setPreview(await leadsService.preview(buildSpec(form)));
      } else {
        await leadsService.propose(buildSpec(form));
        onDone();
      }
    } catch (e) {
      if (e instanceof LeadsApiError && e.details?.erros) {
        setErrors(e.details.erros.map((x) => `${x.campo}: ${x.mensagem}`));
      } else {
        setErrors([e instanceof LeadsApiError ? e.message : 'Não foi possível concluir.']);
      }
    } finally {
      setBusy(null);
    }
  };

  if (catalogError) return <p role="alert" className="cmd-card p-4 text-sm text-rose-300">{catalogError}</p>;
  if (!catalogs) return <div role="status" className="cmd-card p-6 text-xs text-slate-500">Carregando formulário…</div>;

  return (
    <form onSubmit={(e) => { e.preventDefault(); void run('preview'); }} className="space-y-4" noValidate>
      <Section n={1} title="Nome do perfil" hint="Ex.: “Patologia das construções”. Um projeto pode ter vários perfis.">
        <input value={form.nome} onChange={(e) => set('nome', e.target.value)} maxLength={80} aria-label="Nome do perfil" className={inputClass} placeholder="Nome do perfil" />
      </Section>

      <Section n={2} title="Setor de atuação (CNAE)" hint={catalogs.cnae.parcial ? 'Lista parcial: só os setores já mapeados. A tabela completa do IBGE ainda não foi importada.' : undefined}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar setor" placeholder="Buscar por nome ou código" className={`${inputClass} pl-9`} />
        </div>
        {form.cnae.length > 0 && <p className="text-[11px] text-violet-300 font-mono">Escolhidos: {[...form.cnae].sort().join(' · ')}</p>}
        <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
          {divisoes.map((d) => (
            <div key={d.codigo}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">{d.codigo} · {d.nome}</p>
              <div className="flex flex-wrap gap-2">
                {d.classes.map((c) => (
                  <Chip key={c.codigo} on={form.cnae.includes(c.codigo)} onClick={() => set('cnae', toggle(form.cnae, c.codigo))}>
                    {c.codigo} {c.nome}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
          {divisoes.length === 0 && <p className="text-xs text-slate-500">Nenhum setor encontrado para “{busca}”.</p>}
        </div>
      </Section>

      <Section n={3} title="Onde buscar">
        <div className="flex flex-wrap gap-1.5">
          {catalogs.ufs.map((u) => <Chip key={u} on={form.ufs.includes(u)} onClick={() => set('ufs', toggle(form.ufs, u))}>{u}</Chip>)}
        </div>
      </Section>

      <Section n={4} title="Porte da empresa" hint="Indica o orçamento provável. MEI ainda não tem fonte de dados.">
        <div className="flex flex-wrap items-center gap-2">
          {catalogs.portes.map((p) => <Chip key={p} on={form.portes.includes(p)} onClick={() => set('portes', toggle(form.portes, p))}>{p}</Chip>)}
          <input value={form.funcionariosMin} onChange={(e) => set('funcionariosMin', e.target.value)} inputMode="numeric" aria-label="Mínimo de funcionários (opcional)" placeholder="Mín. de funcionários" className={`${inputClass} w-44`} />
        </div>
      </Section>

      <Section n={5} title="Sinais de que a empresa pode comprar" hint="Marque o que importa e dê um peso de 1 a 5. Sinais marcados “precisa de fonte nova” ainda não podem ser medidos.">
        <ul className="space-y-2">
          {catalogs.sinais.map((s) => {
            const chosen = form.sinais.find((x) => x.id === s.id);
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 border border-white/5 bg-black/20 px-3 py-2">
                <input
                  type="checkbox"
                  id={`sinal-${s.id}`}
                  checked={Boolean(chosen)}
                  onChange={() => set('sinais', chosen ? form.sinais.filter((x) => x.id !== s.id) : [...form.sinais, { id: s.id, peso: 3 }])}
                  className="accent-violet-500"
                />
                <label htmlFor={`sinal-${s.id}`} className="flex-1 min-w-[200px] text-xs text-slate-300 cursor-pointer">
                  {s.descricao}{' '}
                  {!s.avaliavel_hoje && <span className="text-[10px] font-bold uppercase text-amber-300">· precisa de fonte nova</span>}
                </label>
                {chosen && (
                  <label className="text-[10px] uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    Peso
                    <select
                      value={chosen.peso}
                      onChange={(e) => set('sinais', form.sinais.map((x) => (x.id === s.id ? { ...x, peso: Number(e.target.value) } : x)))}
                      className="bg-black/40 border border-white/10 text-xs text-white px-2 py-1"
                    >
                      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section n={6} title="Quem contatar">
        <p className="text-[10px] uppercase tracking-wider text-slate-500">Cargo</p>
        <div className="flex flex-wrap gap-2">
          {catalogs.papeis_contato.map((p) => <Chip key={p} on={form.papeis.includes(p)} onClick={() => set('papeis', toggle(form.papeis, p))}>{PAPEL_LABEL[p] ?? p}</Chip>)}
        </div>
        <p className="text-[10px] uppercase tracking-wider text-slate-500 pt-1">Canal</p>
        <div className="flex flex-wrap gap-2">
          {catalogs.canais_contato.map((c) => <Chip key={c} on={form.canais.includes(c)} onClick={() => set('canais', toggle(form.canais, c))}>{CANAL_LABEL[c] ?? c}</Chip>)}
        </div>
      </Section>

      <Section n={7} title="Exclusões" hint="Clientes que você já tem e concorrentes. Um por linha. Remover exclusões depois exige aprovação de Conselheiro.">
        <textarea value={form.exclCnpjs} onChange={(e) => set('exclCnpjs', e.target.value)} rows={3} aria-label="CNPJs a excluir" placeholder="CNPJs (um por linha)" className={inputClass} />
        <textarea value={form.exclDominios} onChange={(e) => set('exclDominios', e.target.value)} rows={2} aria-label="Sites a excluir" placeholder="Sites/domínios (um por linha)" className={inputClass} />
        <textarea value={form.exclCnaes} onChange={(e) => set('exclCnaes', e.target.value)} rows={2} aria-label="CNAEs de concorrentes" placeholder="CNAEs de concorrentes (um por linha, ex.: 71.12-0)" className={inputClass} />
      </Section>

      <Section n={8} title="Frequência da busca">
        <select value={form.cadenciaDias} onChange={(e) => set('cadenciaDias', Number(e.target.value))} aria-label="Frequência" className={`${inputClass} w-56`}>
          {CADENCIAS.filter((d) => d >= catalogs.cadencia_minima_dias).map((d) => <option key={d} value={d}>A cada {d} dias</option>)}
        </select>
        <p className="text-[11px] text-slate-500">A primeira coleta não acontece ao aprovar: ela é disparada pela equipe quando a infraestrutura estiver pronta.</p>
      </Section>

      {errors.length > 0 && (
        <ul role="alert" className="border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200 space-y-1">
          {errors.map((e) => <li key={e}>• {e}</li>)}
        </ul>
      )}

      {preview && (
        <section aria-label="Prévia" className="cmd-card p-5 space-y-4">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-violet-300">Prévia</p>
          {preview.sensivel ? (
            <p className="flex gap-2 text-sm text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Mudança <strong>sensível</strong> ({preview.motivos_sensivel.join('; ')}): só um Conselheiro ou admin pode aprová-la, e não pode ser quem propôs.</span>
            </p>
          ) : (
            <p className="text-sm text-slate-300">Mudança comum: outro líder do projeto pode aprovar.</p>
          )}
          {preview.plano_de_fontes.sinais_nao_avaliaveis.length > 0 && (
            <p className="flex gap-2 text-sm text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Estes sinais <strong>ainda não podem ser medidos</strong> e não contarão na nota: {preview.plano_de_fontes.sinais_nao_avaliaveis.join(', ')}.</span>
            </p>
          )}
          <div>
            <p className="text-xs font-bold text-white mb-2">APIs e fontes que este perfil precisa</p>
            <ul className="space-y-2">
              {preview.plano_de_fontes.fontes.map((f) => (
                <SourceCard key={f.id} source={f} canManage={canManageCredentials} onSaved={() => void run('preview')} />
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancelar</button>
        <button type="submit" disabled={busy !== null} className="inline-flex items-center gap-2 border border-white/15 px-5 py-2 text-xs font-bold uppercase tracking-widest text-slate-200 hover:border-violet-400/50 disabled:opacity-50">
          {busy === 'preview' && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />} Pré-visualizar
        </button>
        <button type="button" onClick={() => void run('send')} disabled={busy !== null || !preview} className="inline-flex items-center gap-2 bg-[#8C04EC] px-5 py-2 text-xs font-black uppercase tracking-widest text-white hover:bg-[#9F1FF2] disabled:opacity-40">
          {busy === 'send' && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />} Enviar para aprovação
        </button>
      </div>
    </form>
  );
}
