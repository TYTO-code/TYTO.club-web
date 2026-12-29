import React, { useMemo, useState } from "react";
import {
  Star,
  Terminal,
  Server,
  BrainCircuit,
  Layout,
  Layers,
  ShieldCheck,
  Briefcase,
  Newspaper,
  BookOpen,
  X,
  Users,
  User,
} from "lucide-react";
import DrachmaCoin from "./dracmas/DrachmaCoin";

import { doc, setDoc, arrayUnion } from "firebase/firestore";
import { checkAccess } from "../utils/tierValidation";
import {
  acceptMission,
  type Mission,
} from "../services/missionService";
import { useUserData } from "../hooks/useUserData";
import { useMissionParticipants } from "../hooks/useMissionParticipants";
import { auth, db } from "../services/firebase";
import { useAlertModal } from "./AlertModalProvider";
import PapelPendulo from "./PapelPendulo";
import {
  MISSION_CATEGORIES,
  resolveMissionCategory,
  resolveMissionSubcategory,
} from "../constants/registry";
import { createDispute } from "../services/disputeService";
import DisputeMissionModal from "./modals/DisputeMissionModal";
import MissionTaskPanel from "./clickup/MissionTaskPanel";
import EditMissionModal from "./modals/EditMissionModal";
import { completersOf, editsRemaining } from "../types/mission";
import MissionTaskProgressBar from "./clickup/MissionTaskProgressBar";

interface MissionBoardUser {
  tier?: string;
}

interface MissionBoardProps {
  user: MissionBoardUser | null;
  missions: Mission[];
  loading: boolean;
  error: string | null;
  refreshMissions: () => Promise<void>;
  filterCategory: string;
  filterSubcategory?: string;
  searchQuery: string;
  missionScope: "all" | "public" | "team";
  selectedProject: string;
  userProjects: {
    id: string;
    title?: string;
  }[];
  /** Projetos em que o usuário é líder: pode gerenciar as tasks do ClickUp das missões. */
  leaderProjectIds?: string[];
  showCompleted: boolean;
}

function isMissionCompleted(mission: Mission): boolean {
  return (
    mission.status === "completed" ||
    Boolean(mission.completedBy)
  );
}

export default function MissionBoard({
  user,
  missions,
  loading,
  error,
  refreshMissions,
  filterCategory,
  filterSubcategory,
  searchQuery,
  missionScope,
  selectedProject,
  userProjects,
  leaderProjectIds = [],
  showCompleted,
}: MissionBoardProps) {
  // Guarda só o id: depois de recarregar (ex.: tasks vinculadas), o modal
  // mostra a versão nova da missão sem precisar sincronizar estado.
  const [selectedMissionId, setSelectedMissionId] =
    useState<string | null>(null);
  const selectedMission = useMemo(
    () => missions.find((mission) => mission.id === selectedMissionId) ?? null,
    [missions, selectedMissionId]
  );
  const setSelectedMission = (mission: Mission | null) =>
    setSelectedMissionId(mission?.id ?? null);

  const { participants: missionParticipants, loading: loadingParticipants } =
    useMissionParticipants(
      selectedMission && !isMissionCompleted(selectedMission) ? selectedMission.id : null
    );

  const [
    acceptingMissionId,
    setAcceptingMissionId,
  ] = useState<string | null>(null);

  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

  const { userData } = useUserData();
  const { showAlert } = useAlertModal();

  const handleSubmitDispute = async (mission: Mission, reason: string) => {
    if (!reason) {
      showAlert("Explique por que você está contestando esta missão.", { type: "warning" });
      return;
    }

    const currentUserUid = auth.currentUser?.uid;

    if (!currentUserUid) {
      showAlert("Você precisa estar logado para contestar uma missão.", { type: "warning" });
      return;
    }

    setIsSubmittingDispute(true);

    try {
      await createDispute(mission, reason);
      showAlert("Contestação enviada! Os Conselheiros, o Tribuno da sua Polis e quem concluiu a missão foram avisados.", { type: "success" });
      setIsDisputeModalOpen(false);
      setSelectedMission(null);
    } catch (disputeError) {
      const message = disputeError instanceof Error ? disputeError.message : "Erro ao contestar missão.";
      showAlert(message, { type: "error" });
      console.error("Erro ao contestar missão:", disputeError);
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  const categoryIcons: Record<
    string,
    React.ElementType
  > = {
    // Categorias atuais
    Web: Layout,
    Infra: Terminal,
    IA: BrainCircuit,
    Arquitetura: Layers,
    Segurança: ShieldCheck,
    Comercial: Briefcase,
    Midia: Newspaper,
    Pesquisa: BookOpen,
    // Valores legados salvos antes das subcategorias
    Infrastructure: Terminal,
    Backend: Server,
    AI: BrainCircuit,
    Frontend: Layout,
    Mídias: Newspaper,
    "Pesquisa Academica": BookOpen,
  };

  const userProjectIds = useMemo(
    () =>
      new Set(
        userProjects.map(
          (project) => project.id
        )
      ),
    [userProjects]
  );

  const normalizedSearch =
    searchQuery.trim().toLowerCase();

  const filteredMissions = useMemo(
    () =>
      missions.filter((mission) => {
        /*
         * Missões canceladas não pertencem ao mural.
         * Missões concluídas continuam visíveis como histórico.
         */
        if (mission.status === "cancelled") {
          return false;
        }

        if (!showCompleted && isMissionCompleted(mission)) {
          return false;
        }

        const missionCategory =
          resolveMissionCategory(mission.category);

        const missionSubcategory =
          resolveMissionSubcategory(
            mission.category,
            mission.subcategory
          );

        const matchesCategory =
          filterCategory === "All" ||
          missionCategory === filterCategory;

        const matchesSubcategory =
          !filterSubcategory ||
          filterSubcategory === "All" ||
          missionSubcategory === filterSubcategory;

        const titleMatch =
          mission.title
            ?.toLowerCase()
            .includes(normalizedSearch) ??
          false;

        const descriptionMatch =
          mission.description
            ?.toLowerCase()
            .includes(normalizedSearch) ??
          false;

        const missionProjectId =
          mission.projectId ?? null;

        /*
         * O backend já normaliza documentos antigos.
         * Por isso, scope é a fonte oficial para definir
         * se a missão é pública ou de projeto.
         */
        const isPublicMission =
          mission.scope === "public";

        const belongsToUserProject =
          Boolean(
            missionProjectId &&
              userProjectIds.has(
                missionProjectId
              )
          );

        const visibleToUser =
          missionScope === "public"
            ? isPublicMission
            : missionScope === "team"
              ? Boolean(
                  missionProjectId &&
                    missionProjectId ===
                      selectedProject &&
                    belongsToUserProject
                )
              : isPublicMission ||
                belongsToUserProject;

        return (
          matchesCategory &&
          matchesSubcategory &&
          (titleMatch ||
            descriptionMatch) &&
          visibleToUser
        );
      }),
    [
      missions,
      filterCategory,
      filterSubcategory,
      normalizedSearch,
      missionScope,
      selectedProject,
      userProjectIds,
      showCompleted,
    ]
  );

  const handleAcceptMission = async (
    mission: Mission
  ) => {
    if (
      acceptingMissionId ||
      isMissionCompleted(mission)
    ) {
      return;
    }

    setAcceptingMissionId(mission.id);

    try {
      await acceptMission(mission.id);

      // Usa auth.currentUser (sessão do Firebase Auth, disponível na hora,
      // sem round-trip de rede) em vez de userData (que vem de uma chamada
      // REST separada e pode ainda não ter resolvido neste momento) — caso
      // contrário o próprio uid de quem aceitou pode nunca ser gravado aqui.
      const acceptingUid = auth.currentUser?.uid;

      if (acceptingUid) {
        try {
          await setDoc(
            doc(db, "missionWatchers", mission.id),
            { uids: arrayUnion(acceptingUid) },
            { merge: true }
          );
        } catch (watcherError) {
          console.error("Erro ao registrar interesse na missão:", watcherError);
        }
      }

      showAlert(
        "Contrato aceito! Vá para 'Missões Ativas' para tentar concluí-lo primeiro.",
        { type: "success" }
      );

      setSelectedMission(null);
      await refreshMissions();
    } catch (acceptError) {
      const message =
        acceptError instanceof Error
          ? acceptError.message
          : "Erro ao aceitar contrato.";

      showAlert(message, { type: "error" });
      console.error(
        "Erro ao aceitar contrato:",
        acceptError
      );
    } finally {
      setAcceptingMissionId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center animate-pulse text-cyan-500 font-mono">
        PROCURANDO POR CONTRATOS...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 text-center text-red-400 font-mono">
        <p>{error}</p>

        <button
          type="button"
          onClick={() =>
            void refreshMissions()
          }
          className="mt-4 rounded-lg border border-red-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-red-500/10"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const currentUserTier =
    userData?.tier ??
    user?.tier ??
    "1";

  const selectedMissionCompleted =
    selectedMission
      ? isMissionCompleted(
          selectedMission
        )
      : false;

  const selectedMissionUnlocked =
    selectedMission
      ? checkAccess(
          currentUserTier,
          selectedMission.minTier
        )
      : false;

  return (
    <div className="w-full space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-b border-white/10 pb-2">
        Mural de Recompensas
      </h2>

      {filteredMissions.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-white/10 text-slate-500 font-mono text-sm">
          Nenhum contrato disponível para os
          filtros selecionados.
        </div>
      ) : (
        <>
        <div className="gerente-mural grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMissions.map(
            (mission) => {
              const isUnlocked =
                checkAccess(
                  currentUserTier,
                  mission.minTier
                );

              const Icon =
                categoryIcons[
                  mission.category
                ] ?? Terminal;

              const completed =
                isMissionCompleted(
                  mission
                );

              return (
                <PapelPendulo key={mission.id} className="gerente-paper-wrap" animado={!completed}>
                <div
                  data-tutorial="mission-card"
                  onClick={() =>
                    setSelectedMission(
                      mission
                    )
                  }
                  className={`gerente-paper p-5 border transition-all group cursor-pointer relative overflow-hidden ${
                    completed
                      ? "bg-amber-500/5 border-amber-500/20 opacity-80"
                      : isUnlocked
                        ? "mission-card cmd-metal border-0 hover:brightness-110"
                        : "bg-black/20 border-white/5 opacity-60 grayscale"
                  }`}
                >
                  {completed && (
                    <div className="absolute top-0 right-0 bg-yellow-500/20 text-yellow-500 text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest">
                      Reivindicada
                    </div>
                  )}

                  <div className="flex justify-between items-start mb-4">
                    <div
                      className={`p-2 rounded-lg ${
                        completed
                          ? "bg-yellow-500/10"
                          : "bg-black/40"
                      }`}
                    >
                      <Icon
                        className={`w-6 h-6 ${
                          completed
                            ? "text-yellow-500"
                            : isUnlocked
                              ? "text-cyan-400"
                              : "text-slate-600"
                        }`}
                      />
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-1 group-hover:text-cyan-400 transition-colors">
                    {mission.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2">
                    {mission.description}
                  </p>

                  {mission.clickupProgress && (
                    <MissionTaskProgressBar progress={mission.clickupProgress} />
                  )}

                  {completed &&
                    mission.completedBy && (
                      <p className="mt-3 text-xs text-yellow-500/80 font-mono">
                        🏆 Concluída por{" "}
                        <span className="font-bold">
                          {
                            mission
                              .completedBy
                              .name
                          }
                        </span>
                      </p>
                    )}
                </div>
                </PapelPendulo>
              );
            }
          )}
        </div>
        </>
      )}

      {selectedMission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() =>
            setSelectedMission(null)
          }
        >
          <div
            className="relative w-full max-w-lg bg-slate-950 border border-white/10 rounded-2xl p-8 shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <button
              type="button"
              onClick={() =>
                setSelectedMission(null)
              }
              aria-label="Fechar detalhes da missão"
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div
                className={`p-3 rounded-xl ${
                  selectedMissionCompleted
                    ? "bg-yellow-500/10"
                    : "bg-cyan-500/10"
                }`}
              >
                {React.createElement(
                  categoryIcons[
                    selectedMission
                      .category
                  ] ?? Terminal,
                  {
                    className: `w-8 h-8 ${
                      selectedMissionCompleted
                        ? "text-yellow-500"
                        : "text-cyan-400"
                    }`,
                  }
                )}
              </div>

              <div>
                <span
                  className={`text-[10px] font-black uppercase tracking-widest ${
                    selectedMissionCompleted
                      ? "text-yellow-500"
                      : "text-cyan-500"
                  }`}
                >
                  {(() => {
                    const parentCategory =
                      resolveMissionCategory(
                        selectedMission.category
                      );

                    const subcategory =
                      resolveMissionSubcategory(
                        selectedMission.category,
                        selectedMission.subcategory
                      );

                    const label = parentCategory
                      ? MISSION_CATEGORIES[parentCategory].label
                      : selectedMission.category;

                    return subcategory
                      ? `${label} · ${subcategory}`
                      : label;
                  })()}
                </span>

                <h2 className="text-2xl font-bold text-white leading-tight">
                  {selectedMission.title}
                </h2>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <p className="text-slate-300 leading-relaxed font-light whitespace-pre-line">
                {
                  selectedMission.description
                }
              </p>

              <div className="flex items-center gap-6 p-4 bg-white/5 rounded-xl border border-white/5">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Recompensa em XP
                  </span>

                  <span className="neon-text font-black flex items-center gap-1 text-lg">
                    <Star className="w-4 h-4 fill-cyan-400" />
                    {selectedMission.clickupProgress
                      ? "pelo Tier do projeto"
                      : selectedMission.rewardXp}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Recompensa em Dracmas
                  </span>

                  <span className="neon-text-magenta font-black flex items-center gap-1 text-lg">
                    <DrachmaCoin size={16} />
                    {
                      selectedMission
                        .rewardDracmas
                    }
                  </span>
                </div>
              </div>

              {auth.currentUser?.uid &&
                selectedMission.donatedBy === auth.currentUser.uid &&
                !isMissionCompleted(selectedMission) &&
                selectedMission.status !== "cancelled" &&
                !selectedMission.clickupFrozen && (
                  <button
                    type="button"
                    disabled={editsRemaining(selectedMission) === 0}
                    onClick={() => setIsEditModalOpen(true)}
                    className="w-full py-2.5 bg-white/5 hover:bg-cyan-500/10 disabled:opacity-40 disabled:hover:bg-white/5 text-cyan-300 font-bold text-xs uppercase tracking-widest rounded-xl border border-cyan-500/20 transition-colors"
                  >
                    {editsRemaining(selectedMission) === 0
                      ? "Edições esgotadas (2 de 2)"
                      : `Editar missão (${editsRemaining(selectedMission)} de 2 restantes)`}
                  </button>
                )}

              <MissionTaskPanel
                mission={selectedMission}
                canManage={
                  Boolean(auth.currentUser?.uid) &&
                  (selectedMission.donatedBy === auth.currentUser?.uid ||
                    (typeof selectedMission.projectId === "string" &&
                      leaderProjectIds.includes(selectedMission.projectId)))
                }
                onChanged={refreshMissions}
              />

              {!selectedMissionCompleted && (
                <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                  <span className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase font-bold mb-3">
                    <Users className="w-3.5 h-3.5" />
                    Inscritos {missionParticipants.length > 0 && `(${missionParticipants.length})`}
                  </span>

                  {loadingParticipants ? (
                    <p className="text-xs text-slate-500 font-mono">Carregando...</p>
                  ) : missionParticipants.length === 0 ? (
                    <p className="text-xs text-slate-500 font-mono">Ninguém se inscreveu ainda.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {missionParticipants.map((participant) => (
                        <div
                          key={participant.uid}
                          className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-full pl-1 pr-3 py-1"
                        >
                          <div className="w-6 h-6 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30 overflow-hidden shrink-0">
                            {participant.photoUrl ? (
                              <img
                                src={participant.photoUrl}
                                alt={participant.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-3.5 h-3.5 text-purple-400" />
                            )}
                          </div>
                          <span className="text-xs font-bold text-slate-200">{participant.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedMissionCompleted ? (
              <div className="space-y-3">
                <div className="w-full py-4 bg-yellow-500/10 text-yellow-500 font-bold text-center rounded-xl border border-yellow-500/20 flex flex-col items-center justify-center">
                  {selectedMission.completedBy ? (
                    <>
                      <span className="uppercase text-[10px] tracking-widest mb-1 opacity-80">
                        Recompensa resgatada por
                      </span>

                      <span className="text-lg">
                        {
                          selectedMission
                            .completedBy.name
                        }
                      </span>
                    </>
                  ) : (
                    <span className="uppercase text-xs tracking-widest">
                      Missão concluída
                    </span>
                  )}
                </div>

                {isMissionCompleted(selectedMission) &&
                  completersOf(selectedMission).length > 0 &&
                  !completersOf(selectedMission).some((completer) => completer.uid === auth.currentUser?.uid) && (
                    <button
                      type="button"
                      onClick={() => setIsDisputeModalOpen(true)}
                      className="w-full py-3 bg-white/5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 font-bold text-xs uppercase tracking-widest rounded-xl border border-white/10 hover:border-rose-500/30 transition-colors"
                    >
                      Contestar conclusão
                    </button>
                  )}
              </div>
            ) : selectedMissionUnlocked ? (
              <button
                type="button"
                data-tutorial="mission-accept"
                onClick={() =>
                  void handleAcceptMission(
                    selectedMission
                  )
                }
                disabled={
                  acceptingMissionId !==
                  null
                }
                className="mech-button w-full py-4 text-cyan-300 font-black uppercase tracking-widest transition-all disabled:cursor-not-allowed disabled:opacity-50"
              >
                {acceptingMissionId ===
                selectedMission.id
                  ? "ASSINANDO..."
                  : "ASSINAR CONTRATO"}
              </button>
            ) : (
              <div data-tutorial="mission-accept" className="w-full py-4 bg-white/5 text-slate-500 font-bold text-center rounded-xl border border-dashed border-white/10 uppercase text-xs">
                Acesso restrito: requer patente{" "}
                {selectedMission.minTier}
              </div>
            )}
          </div>
        </div>
      )}

      {isEditModalOpen && selectedMission && (
        <EditMissionModal
          mission={selectedMission}
          onClose={() => setIsEditModalOpen(false)}
          onSaved={refreshMissions}
        />
      )}

      {isDisputeModalOpen && selectedMission && (
        <DisputeMissionModal
          mission={selectedMission}
          isSubmitting={isSubmittingDispute}
          onClose={() => setIsDisputeModalOpen(false)}
          onSubmit={(reason) => void handleSubmitDispute(selectedMission, reason)}
        />
      )}
    </div>
  );
}