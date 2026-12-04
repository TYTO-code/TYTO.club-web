'use client';

import AmountField from './dracmas/AmountField';
import { useEffect, useState, type FormEvent, } from 'react';

/** Teto de XP de missão sem projeto (docs/XP.md Art. 3º §2º-A); mesma regra na TYTO.club-API. */
const NON_PROJECT_MISSION_XP_CAP = 75;

import {
  X,
  Globe,
  Lock,
  Loader2,
  Users,
} from 'lucide-react';

import {
  createMissionWithRewardPool,
  type CreateMissionInput,
} from '../services/missionService';
import { MISSION_CATEGORIES_LIST } from '../constants/registry';
import { CLAN_TIERS } from '../constants/tiers';
import {
  allowedCommunityTiers,
  type CommunityProfile,
} from '../constants/communityMissionTiers';
import { useAlertModal } from './AlertModalProvider';

interface LeaderProject {
  id: string;
  title: string;
}

interface CreateMissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderProjects: LeaderProject[];
  /** Saldo de quem cria: o pool sai da carteira dele, então o campo avisa se não cobrir. */
  balance?: number;
  /** Cargo de quem cria (`users/{uid}`): Conselheiro, Rex ou admin veem os Tiers de comunidade. */
  profile?: CommunityProfile | null;
  onMissionCreated?: () => void | Promise<void>;
}

export default function CreateMissionModal({
  isOpen,
  onClose,
  leaderProjects,
  balance,
  profile,
  onMissionCreated,
}: CreateMissionModalProps) {
  const { showAlert } = useAlertModal();

  // Só o formulário: quem decide se o cargo pode usar o Tier (e o XP) é a TYTO.club-API.
  const communityTiers =
    allowedCommunityTiers(profile);

  const canCreateCommunity =
    communityTiers.length > 0;

  const [communityTier, setCommunityTier] =
    useState<number | null>(null);

  const [title, setTitle] =
    useState('');

  const [description, setDescription] =
    useState('');

  const [category, setCategory] =
    useState('Web');

  const [subcategory, setSubcategory] =
    useState('');

  const [isPublic, setIsPublic] =
    useState(true);

  const [
    selectedProject,
    setSelectedProject,
  ] = useState('');

  const [rewardXp, setRewardXp] =
    useState(50);

  const [
    rewardDracmas,
    setRewardDracmas,
  ] = useState(50);

  const [targetCountry] = useState('BR');

  const [minTier, setMinTier] =
    useState('Neófito');

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const firstProject =
      leaderProjects[0];

    setSelectedProject(
      firstProject?.id ?? ''
    );
  }, [isOpen, leaderProjects]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const originalOverflow =
      document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow =
        originalOverflow;
    };
  }, [isOpen]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('Web');
    setSubcategory('');
    setIsPublic(true);
    setSelectedProject(
      leaderProjects[0]?.id ?? ''
    );
    setRewardXp(50);
    setRewardDracmas(50);
    setMinTier('Neófito');
    setCommunityTier(null);
    setError(null);
  };

  const handleClose = () => {
    if (submitting) {
      return;
    }

    resetForm();
    onClose();
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError(null);

    const normalizedTitle =
      title.trim();

    const normalizedDescription =
      description.trim();

    if (!normalizedTitle) {
      setError(
        'Informe o título da missão.'
      );
      return;
    }

    if (!normalizedDescription) {
      setError(
        'Informe a descrição da missão.'
      );
      return;
    }

    if (
      !Number.isInteger(rewardXp) ||
      rewardXp < 0
    ) {
      setError(
        'A recompensa em XP deve ser um número inteiro válido.'
      );
      return;
    }

    const isCommunity =
      isPublic && communityTier !== null;

    // docs/XP.md Art. 3º §2º-A: missão sem projeto vale no máximo 75 XP (a API recusa acima disso).
    // Missão de projeto paga o XP do Tier do projeto, seja qual for o valor digitado.
    // Missão da comunidade (§2º-B): o XP vem do Tier escolhido, não deste campo.
    if (!isCommunity && isPublic && rewardXp > NON_PROJECT_MISSION_XP_CAP) {
      setError(
        `Missão sem projeto vale no máximo ${NON_PROJECT_MISSION_XP_CAP} XP.`
      );
      return;
    }

    if (
      !Number.isInteger(
        rewardDracmas
      ) ||
      rewardDracmas <= 0
    ) {
      setError(
        'A recompensa em Dracmas deve ser um número inteiro maior que zero.'
      );
      return;
    }

    if (
      !isPublic &&
      !selectedProject
    ) {
      setError(
        'Selecione o projeto da missão.'
      );
      return;
    }

    const missionData: CreateMissionInput = {
      title: normalizedTitle,
      description: normalizedDescription,
      category,
      ...(subcategory ? { subcategory } : {}),
      rewardXp: isCommunity
        ? 0
        : rewardXp,
      rewardDracmas,
      minTier,
      scope: isPublic ? 'public' : 'project',

      ...(isCommunity && communityTier !== null
        ? { communityTier }
        : {}),

      targetCountry,
      targetCountries:
        targetCountry === 'GLOBAL'
          ? ['GLOBAL']
          : [targetCountry],

      ...(isPublic
        ? {}
        : {
            projectId: selectedProject,
          }),
    };

    setSubmitting(true);

    try {
      await createMissionWithRewardPool(
        missionData
      );

      await onMissionCreated?.();

      showAlert(
        isCommunity
          ? 'Missão da comunidade criada! Os Dracmas foram reservados e o XP vem do Tier escolhido.'
          : 'Missão criada com sucesso! Os Dracmas foram reservados no pool de recompensa.',
        { type: 'success' }
      );

      resetForm();
      onClose();
    } catch (submitError) {
      console.error(
        'Erro ao criar missão:',
        submitError
      );

      const message =
        submitError instanceof Error
          ? submitError.message
          : 'Falha ao criar missão.';

      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  const hasLeaderProjects =
    leaderProjects.length > 0;

  const isCommunityMission =
    isPublic && communityTier !== null;

  const selectedCommunityTier =
    communityTiers.find(
      (tier) => tier.tier === communityTier
    ) ?? null;

  const activeCategorySubcategories =
    MISSION_CATEGORIES_LIST.find(
      (option) => option.id === category
    )?.subcategories ?? [];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(168,85,247,0.15)] cmd-card">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="text-lg font-black uppercase tracking-wider text-white">
              Lançar missão
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              A recompensa será reservada no momento da criação.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Fechar modal"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="mission-title"
              className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
            >
              Título
            </label>

            <input
              id="mission-title"
              type="text"
              value={title}
              onChange={(event) =>
                setTitle(
                  event.target.value
                )
              }
              disabled={submitting}
              maxLength={120}
              required
              className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 disabled:opacity-50"
              placeholder="Ex: Implementar autenticação JWT"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="mission-description"
              className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
            >
              Descrição
            </label>

            <textarea
              id="mission-description"
              value={description}
              onChange={(event) =>
                setDescription(
                  event.target.value
                )
              }
              disabled={submitting}
              maxLength={2000}
              required
              rows={4}
              className="w-full resize-none rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 disabled:opacity-50"
              placeholder="Descreva os objetivos e critérios de conclusão..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="mission-category"
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
              >
                Categoria
              </label>

              <select
                id="mission-category"
                value={category}
                onChange={(event) => {
                  setCategory(
                    event.target.value
                  );
                  setSubcategory('');
                }}
                disabled={submitting}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50"
              >
                {MISSION_CATEGORIES_LIST.map(
                  (option) => (
                    <option
                      key={option.id}
                      value={option.id}
                    >
                      {option.label}
                    </option>
                  )
                )}
              </select>

              {activeCategorySubcategories.length > 0 && (
                <select
                  id="mission-subcategory"
                  value={subcategory}
                  onChange={(event) =>
                    setSubcategory(
                      event.target.value
                    )
                  }
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50"
                >
                  <option value="">
                    Subcategoria (opcional)
                  </option>
                  {activeCategorySubcategories.map(
                    (option) => (
                      <option
                        key={option.id}
                        value={option.id}
                      >
                        {option.label}
                      </option>
                    )
                  )}
                </select>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="mission-tier"
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
              >
                Patente mínima
              </label>

              <select
                id="mission-tier"
                value={minTier}
                onChange={(event) =>
                  setMinTier(
                    event.target.value
                  )
                }
                disabled={submitting}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50"
              >
                {CLAN_TIERS.map((tier) => (
                  <option key={tier.label} value={tier.label}>
                    {tier.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isPublic && canCreateCommunity && (
            <fieldset className="space-y-3">
              <legend className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Tipo de missão
              </legend>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCommunityTier(null)}
                  disabled={submitting}
                  aria-pressed={communityTier === null}
                  className={`rounded-xl border p-3 text-left text-xs transition-all ${
                    communityTier === null
                      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                      : 'border-white/10 bg-black/20 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span className="block font-bold uppercase">Comum</span>
                  <span className="mt-1 block text-[11px] opacity-80">Até {NON_PROJECT_MISSION_XP_CAP} XP</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCommunityTier((current) => current ?? communityTiers[0]?.tier ?? null)}
                  disabled={submitting}
                  aria-pressed={communityTier !== null}
                  className={`rounded-xl border p-3 text-left text-xs transition-all ${
                    communityTier !== null
                      ? 'border-violet-500/40 bg-violet-500/10 text-violet-300'
                      : 'border-white/10 bg-black/20 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-bold uppercase">
                    <Users size={14} />
                    Da comunidade
                  </span>
                  <span className="mt-1 block text-[11px] opacity-80">XP pelo Tier escolhido</span>
                </button>
              </div>

              {communityTier !== null && (
                <div className="space-y-2">
                  <div
                    role="radiogroup"
                    aria-label="Tier da missão da comunidade"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-5"
                  >
                    {communityTiers.map((tier) => {
                      const selected = tier.tier === communityTier;
                      return (
                        <button
                          key={tier.tier}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setCommunityTier(tier.tier)}
                          disabled={submitting}
                          className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-all sm:flex-col sm:items-start ${
                            selected
                              ? 'border-violet-500/50 bg-violet-500/15 text-white'
                              : 'border-white/10 bg-black/20 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className="flex flex-col text-[10px] font-bold uppercase tracking-wider">
                            <span className="whitespace-nowrap">{tier.label}</span>
                            <span className="font-normal normal-case text-slate-400">{tier.name}</span>
                          </span>
                          <span className="text-sm font-black text-violet-300">
                            {tier.xp.toLocaleString('pt-BR')} XP
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-400">
                    Aberta a toda a comunidade. Quem concluir envia para confirmação, e um Conselheiro ou o Rex
                    (nunca quem concluiu) confirma antes do pagamento.
                  </p>
                </div>
              )}
            </fieldset>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {isCommunityMission && selectedCommunityTier ? (
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Recompensa em XP
                </span>

                <div
                  aria-live="polite"
                  className="flex w-full items-baseline justify-between rounded-lg border border-violet-500/30 bg-violet-500/10 p-3"
                >
                  <span className="text-sm font-black text-white">
                    {selectedCommunityTier.xp.toLocaleString('pt-BR')} XP
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                    {selectedCommunityTier.label}
                  </span>
                </div>
              </div>
            ) : (
            <div data-tutorial="mission-xp" className="space-y-2">
              <label
                htmlFor="mission-xp"
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
              >
                Recompensa em XP
              </label>

              <input
                id="mission-xp"
                type="number"
                min="0"
                max={isPublic ? NON_PROJECT_MISSION_XP_CAP : undefined}
                step="1"
                value={rewardXp}
                onChange={(event) =>
                  setRewardXp(
                    Number(
                      event.target.value
                    )
                  )
                }
                disabled={submitting}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50"
              />
            </div>
            )}

            <div data-tutorial="mission-pool">
              <AmountField
                label="Pool de Dracmas"
                value={rewardDracmas}
                onChange={setRewardDracmas}
                balance={balance}
                hint="Sai da sua carteira agora e é pago a quem concluir a missão."
                disabled={submitting}
              />
            </div>
          </div>

          <div data-tutorial="mission-visibility" className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Visibilidade
            </span>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setIsPublic(true)
                }
                disabled={submitting}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold uppercase transition-all ${
                  isPublic
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                    : 'border-white/10 bg-black/20 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Globe size={16} />
                Pública
              </button>

              <button
                type="button"
                onClick={() =>
                  setIsPublic(false)
                }
                disabled={
                  submitting ||
                  !hasLeaderProjects
                }
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold uppercase transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                  !isPublic
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                    : 'border-white/10 bg-black/20 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Lock size={16} />
                Projeto
              </button>
            </div>
          </div>

          {!isPublic && (
            <div className="space-y-2">
              <label
                htmlFor="mission-project"
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400"
              >
                Projeto
              </label>

              <select
                id="mission-project"
                value={selectedProject}
                onChange={(event) =>
                  setSelectedProject(
                    event.target.value
                  )
                }
                disabled={submitting}
                required
                className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-amber-500/50 disabled:opacity-50"
              >
                {leaderProjects.map(
                  (project) => (
                    <option
                      key={project.id}
                      value={project.id}
                    >
                      {project.title}
                    </option>
                  )
                )}
              </select>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-white/10 px-5 py-3 text-xs font-bold uppercase text-slate-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-xs font-black uppercase text-slate-950 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                  Criando...
                </>
              ) : (
                'Criar missão'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}