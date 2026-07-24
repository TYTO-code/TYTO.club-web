import React, { useState, useEffect } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import {
  Star,
  Coins,
  Terminal,
  Server,
  BrainCircuit,
  Layout,
  X,
} from "lucide-react";

import { db } from "../services/firebase";
import { checkAccess } from "../utils/tierValidation";
import { acceptMission, type Mission } from "../services/missionService";
import { useUserData } from "../hooks/useUserData";
import { useUserProfile } from "../hooks/useUserProfile";

interface MissionBoardProps {
  user: any;
  missions: Mission[];
  loading: boolean;
  error: string | null;
  refreshMissions: () => Promise<void>;
  filterCategory: string;
  searchQuery: string;
  missionScope: "all" | "public" | "team";
  selectedProject: string;
  userProjects: {
    id: string;
    title?: string;
  }[];
}

export default function MissionBoard({
  user,
  missions: initialMissions,
  loading: initialLoading,
  error,
  refreshMissions,
  filterCategory,
  searchQuery,
  missionScope,
  selectedProject,
  userProjects,
}: MissionBoardProps) {
  const [missionsList, setMissionsList] = useState<Mission[]>(initialMissions);
  const [isLoading, setIsLoading] = useState<boolean>(initialLoading);
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [acceptingMissionId, setAcceptingMissionId] = useState<string | null>(null);

  const { userData } = useUserData();
  const { profile: userProfile } = useUserProfile();

  const userCountry = (
    userProfile?.countryCode ||
    userData?.countryCode ||
    user?.countryCode ||
    "BR"
  )
    .trim()
    .toUpperCase();

  const categoryIcons: Record<string, React.ElementType> = {
    Infra: Terminal,
    Infrastructure: Terminal,
    Backend: Server,
    IA: BrainCircuit,
    AI: BrainCircuit,
    Frontend: Layout,
  };

  const userProjectIds = userProjects?.map((project) => project.id) ?? [];
  const normalizedSearch = searchQuery.trim().toLowerCase();

  // Escuta no Firestore para buscar missões dinâmicas filtradas por região
  useEffect(() => {
    const missionsRef = collection(db, "missions");
    const q = query(
      missionsRef,
      where("targetCountries", "array-contains-any", [userCountry, "GLOBAL"])
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((docSnapshot) => {
          const docData = docSnapshot.data() as any;

          return {
            id: docSnapshot.id,
            ...docData,
            rewardXp: docData.rewardXp ?? docData.reward ?? 0,
            rewardDracmas:
              docData.rewardDracmas ??
              Math.floor((docData.reward ?? 0) * 0.5) ??
              0,
            minTier: docData.minTier ?? docData.tier ?? "1",
          } as Mission;
        });

        const sortedData = data.sort((a: any, b: any) => {
          const timeA = a.createdAt?.seconds || 0;
          const timeB = b.createdAt?.seconds || 0;
          return timeB - timeA;
        });

        setMissionsList(sortedData);
        setIsLoading(false);
      },
      (err) => {
        console.error("Erro ao carregar missões globais/regionais:", err);
        setMissionsList(initialMissions);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userCountry, initialMissions]);

  const filteredMissions = missionsList.filter((mission) => {
    const matchesCategory =
      filterCategory === "All" || mission.category === filterCategory;

    const titleMatch =
      mission.title?.toLowerCase().includes(normalizedSearch) ?? false;

    const descriptionMatch =
      mission.description?.toLowerCase().includes(normalizedSearch) ?? false;

    const missionProjectId = mission.projectId ?? null;
    const isPublicMission = mission.scope === "public" || mission.isPublic !== false;

    const visibleToUser =
      missionScope === "public"
        ? isPublicMission
        : missionScope === "team"
        ? Boolean(
            missionProjectId && missionProjectId === selectedProject
          )
        : isPublicMission ||
          Boolean(
            missionProjectId && userProjectIds.includes(missionProjectId)
          );

    return matchesCategory && (titleMatch || descriptionMatch) && visibleToUser;
  });

  const handleAcceptMission = async (mission: Mission) => {
    if (acceptingMissionId) return;

    setAcceptingMissionId(mission.id);

    try {
      await acceptMission(mission.id);

      alert(
        "Contrato aceito! Vá para 'Missões Ativas' para tentar concluí-lo primeiro."
      );

      setSelectedMission(null);
      await refreshMissions();
    } catch (acceptError) {
      const message =
        acceptError instanceof Error
          ? acceptError.message
          : "Erro ao aceitar contrato.";

      alert(message);
      console.error("Erro ao aceitar contrato:", acceptError);
    } finally {
      setAcceptingMissionId(null);
    }
  };

  if (isLoading) {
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
          onClick={() => void refreshMissions()}
          className="mt-4 rounded-lg border border-red-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-red-500/10"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const currentUserTier = userData?.tier || user?.tier || "1";

  return (
    <div className="w-full space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-b border-white/10 pb-2">
        Mural de Recompensas
      </h2>

      {filteredMissions.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-white/10 text-slate-500 font-mono text-sm">
          Nenhum contrato disponível para os filtros selecionados.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMissions.map((mission) => {
            const isUnlocked = checkAccess(currentUserTier, mission.minTier);
            const Icon = categoryIcons[mission.category] || Terminal;
            const isGloballyCompleted =
              mission.status === "completed" || Boolean(mission.completedBy);

            return (
              <div
                key={mission.id}
                onClick={() => setSelectedMission(mission)}
                className={`p-5 rounded-xl border transition-all group cursor-pointer relative overflow-hidden ${
                  isGloballyCompleted
                    ? "bg-yellow-500/5 border-yellow-500/20 opacity-80"
                    : isUnlocked
                    ? "bg-white/5 border-white/10 hover:border-cyan-500/50 hover:bg-white/[0.07]"
                    : "bg-black/20 border-white/5 opacity-60 grayscale"
                }`}
              >
                {isGloballyCompleted && (
                  <div className="absolute top-0 right-0 bg-yellow-500/20 text-yellow-500 text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest">
                    Reivindicada
                  </div>
                )}

                <div className="flex justify-between items-start mb-4">
                  <div
                    className={`p-2 rounded-lg ${
                      isGloballyCompleted ? "bg-yellow-500/10" : "bg-black/40"
                    }`}
                  >
                    <Icon
                      className={`w-6 h-6 ${
                        isGloballyCompleted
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

                {isGloballyCompleted && mission.completedBy && (
                  <p className="mt-3 text-xs text-yellow-500/80 font-mono">
                    🏆 Concluída por{" "}
                    <span className="font-bold">{mission.completedBy.name}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selectedMission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedMission(null)}
        >
          <div
            className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-2xl p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMission(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div
                className={`p-3 rounded-xl ${
                  selectedMission.completedBy
                    ? "bg-yellow-500/10"
                    : "bg-cyan-500/10"
                }`}
              >
                {React.createElement(
                  categoryIcons[selectedMission.category] || Terminal,
                  {
                    className: `w-8 h-8 ${
                      selectedMission.completedBy
                        ? "text-yellow-500"
                        : "text-cyan-400"
                    }`,
                  }
                )}
              </div>

              <div>
                <span
                  className={`text-[10px] font-black uppercase tracking-widest ${
                    selectedMission.completedBy
                      ? "text-yellow-500"
                      : "text-cyan-500"
                  }`}
                >
                  {selectedMission.category}
                </span>

                <h2 className="text-2xl font-bold text-white leading-tight">
                  {selectedMission.title}
                </h2>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <p className="text-slate-300 leading-relaxed font-light whitespace-pre-line">
                {selectedMission.description}
              </p>

              <div className="flex items-center gap-6 p-4 bg-white/5 rounded-xl border border-white/5">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Recompensa em XP
                  </span>
                  <span className="text-cyan-400 font-black flex items-center gap-1 text-lg">
                    <Star className="w-4 h-4 fill-cyan-400" />{" "}
                    {selectedMission.rewardXp}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Recompensa em Dracmas
                  </span>
                  <span className="text-emerald-400 font-black flex items-center gap-1 text-lg">
                    <Coins className="w-4 h-4" />{" "}
                    {selectedMission.rewardDracmas}
                  </span>
                </div>
              </div>
            </div>

            {selectedMission.completedBy ? (
              <div className="w-full py-4 bg-yellow-500/10 text-yellow-500 font-bold text-center rounded-xl border border-yellow-500/20 flex flex-col items-center justify-center">
                <span className="uppercase text-[10px] tracking-widest mb-1 opacity-80">
                  Recompensa resgatada por
                </span>
                <span className="text-lg">
                  {selectedMission.completedBy.name}
                </span>
              </div>
            ) : checkAccess(currentUserTier, selectedMission.minTier) ? (
              <button
                type="button"
                onClick={() => void handleAcceptMission(selectedMission)}
                disabled={acceptingMissionId !== null}
                className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-xl transition-all transform hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(8,145,178,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {acceptingMissionId === selectedMission.id
                  ? "ASSINANDO..."
                  : "ASSINAR CONTRATO"}
              </button>
            ) : (
              <div className="w-full py-4 bg-white/5 text-slate-500 font-bold text-center rounded-xl border border-dashed border-white/10 uppercase text-xs">
                Acesso restrito: requer patente {selectedMission.minTier}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}