import {
  useState,
} from "react";

import { contractRune } from "../utils/contractRune";
import {
  CheckCircle2,
  AlertCircle,
  Zap,
  ArrowRight,
} from "lucide-react";

import { doc, getDoc } from "firebase/firestore";

import "./ActiveContracts.css";

import {
  useActiveContracts,
} from "../hooks/useActiveContracts";

import {
  completeContract,
  type UserMission,
} from "../services/missionService";

import { db } from "../services/firebase";
import { createNotificationsForUsers } from "../services/notificationService";
import { useAlertModal } from "./AlertModalProvider";

import LevelUpModal from "./LevelUpModal";
import DrachmaCoin from "./dracmas/DrachmaCoin";
import MissionDetailModal from "./MissionDetailModal";
import { missionFxAvailable, playMissionCompleteFx } from "./MissionCompleteFx";
import { useOnboarding } from "../hooks/useOnboarding";

interface ActiveContractsProps {
  userId: string;
}

export default function ActiveContracts({
  userId,
}: ActiveContractsProps) {
  const { content: onboardingContent } = useOnboarding();
  const {
    activeContracts,
    loading,
    refreshContracts,
  } = useActiveContracts(userId);

  const { showAlert, showConfirm } = useAlertModal();

  const [
    completingContractId,
    setCompletingContractId,
  ] = useState<string | null>(null);

  const [
    levelUpTier,
    setLevelUpTier,
  ] = useState<string | null>(null);

  const [
    selectedContract,
    setSelectedContract,
  ] = useState<UserMission | null>(null);

  /**
   * `origin` é de onde o efeito de missão concluída sai: o centro do modal (botão Finalizar do modal) ou
   * o botão do cartão. Vindo do modal, o clique já é a confirmação e o modal continua aberto durante o efeito.
   */
  const handleComplete = async (
    contract: UserMission,
    options: { fromModal?: boolean; origin?: { x: number; y: number } } = {}
  ) => {
    if (completingContractId) {
      return;
    }

    if (!options.fromModal) {
      const confirmed =
        await showConfirm(
          `Deseja finalizar o contrato "${contract.title}"?`,
          { title: "Finalizar contrato", confirmLabel: "Finalizar" }
        );

      if (!confirmed) {
        return;
      }
    }

    setCompletingContractId(
      contract.id
    );

    try {
      const result =
        await completeContract(
          contract.id
        );

      await refreshContracts?.();

      // Missão da comunidade (docs/XP.md Art. 3º §2º-B): nada pago ainda, aguarda confirmação.
      if (result.pendingReview) {
        setSelectedContract(null);
        showAlert(
          `Conclusão enviada! Um Conselheiro ou o Rex vai confirmar "${contract.title}" e aí você recebe ${result.rewardXp.toLocaleString("pt-BR")} XP e o pool.`,
          { type: "success" }
        );
        return;
      }

      try {
        const watchersSnap = await getDoc(
          doc(db, "missionWatchers", result.missionId)
        );
        const watcherUids = (watchersSnap.data()?.uids || []) as string[];
        const otherWatchers = watcherUids.filter((uid) => uid !== userId);

        if (otherWatchers.length > 0) {
          await createNotificationsForUsers(otherWatchers, {
            title: "Missão concluída",
            message: `A missão "${contract.title}", que você também aceitou, foi concluída por outro membro.`,
            type: "info",
          });
        }
      } catch (notifyError) {
        console.error("Erro ao notificar interessados na missão:", notifyError);
      }

      if (missionFxAvailable() && options.origin) {
        // Efeito sobre o modal; o modal fecha logo depois dos anéis e as moedas seguem até a carteira.
        const fx = playMissionCompleteFx({
          origin: options.origin,
          rewardXp: result.rewardXp,
          rewardDracmas: result.rewardDracmas,
        });
        window.setTimeout(() => setSelectedContract(null), 900);
        if (result.leveledUp) {
          void fx.then(() => setLevelUpTier(result.newTier));
        }
        return;
      }

      setSelectedContract(null);
      if (result.leveledUp) {
        setLevelUpTier(
          result.newTier
        );
      } else {
        showAlert(
          `Contrato concluído! Você recebeu ${result.rewardXp} XP e ${result.rewardDracmas} Ð.`,
          { type: "success" }
        );
      }
    } catch (error) {
      console.error(
        "Erro ao finalizar o contrato:",
        error
      );

      showAlert(
        error instanceof Error
          ? error.message
          : "Erro ao finalizar o contrato.",
        { type: "error" }
      );
    } finally {
      setCompletingContractId(
        null
      );
    }
  };

  if (loading) {
    return (
      <div className="w-full h-32 flex items-center justify-center cmd-card">
        <div className="w-6 h-6 border-2 border-tyto-violet border-t-transparent rounded-full animate-spin motion-reduce:animate-none" />
      </div>
    );
  }

  if (
    activeContracts.length === 0
  ) {
    return (
      <div className="w-full p-6 flex flex-col items-center justify-center border-dashed text-center cmd-card">
        <AlertCircle className="w-8 h-8 text-slate-600 mb-3" />

        <h3 className="text-slate-400 font-bold uppercase tracking-widest text-sm mb-1">
          {onboardingContent.empty.activeContractsTitle}
        </h3>

        <p className="text-xs text-slate-500 mb-4">
          {onboardingContent.empty.activeContractsText}
        </p>

        <a
          href="/missions"
          className="onboarding-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold uppercase tracking-widest text-white transition-colors"
        >
          {onboardingContent.empty.activeContractsCta} <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <>
      <div className="w-full space-y-4">
        {activeContracts.map(
          (contract) => {
            const isCompleting =
              completingContractId ===
              contract.id;

            const awaitingReview =
              contract.reviewStatus === "pending";

            return (
              <div
                key={contract.id}
                onClick={() => setSelectedContract(contract)}
                className="contract-card relative overflow-hidden bg-gradient-to-r from-tyto-panel to-slate-900 border border-tyto-violet/30 rounded-xl p-5 shadow-[0_0_15px_rgba(140,4,236,0.15)] cursor-pointer"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-tyto-violet/5 rounded-full blur-2xl -mr-10 -mt-10" />

                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="contract-zap w-4 h-4 text-tyto-violet" />
                      {/* No Tema Medieval a runa azul substitui o raio (ActiveContracts.css). */}
                      <span className="contract-rune-icon" aria-hidden="true">
                        {contractRune(contract.id)}
                      </span>

                      <span className="text-[10px] uppercase tracking-[0.2em] text-violet-300 font-bold">
                        Contrato ativo
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-white">
                      {contract.title}
                    </h3>

                    {awaitingReview && (
                      <p className="mt-2 inline-flex rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                        Aguardando confirmação de um Conselheiro ou do Rex
                      </p>
                    )}

                    {contract.reviewStatus === "rejected" && contract.reviewNote && (
                      <p className="mt-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                        <strong className="font-bold uppercase">Conclusão recusada:</strong> {contract.reviewNote}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-3">
                      <div className="contract-reward flex items-center gap-1.5 bg-black/50 px-2.5 py-1 rounded-md border border-white/5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                          Recompensa:
                        </span>

                        <span className="text-xs text-emerald-400 font-black">
                          {contract.rewardXp} XP
                        </span>

                        <span className="text-xs text-slate-600">
                          •
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs text-yellow-500 font-black font-dracma">
                          {contract.rewardDracmas}
                          <DrachmaCoin size={14} />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 mt-4 md:mt-0">
                    <button
                      type="button"
                      data-tutorial="contract-finish"
                      onClick={(event) => {
                        event.stopPropagation();
                        const rect = event.currentTarget.getBoundingClientRect();
                        void handleComplete(contract, {
                          origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
                        });
                      }}
                      disabled={
                        completingContractId !==
                        null ||
                        awaitingReview
                      }
                      className="contract-finish-button medieval-wine border-light-sweep"
                    >
                      <CheckCircle2 className="contract-finish-button__icon" />

                      {isCompleting
                        ? "Finalizando..."
                        : awaitingReview
                          ? "Enviado"
                          : contract.reviewStatus === "rejected"
                            ? "Reenviar"
                            : "Finalizar"}
                    </button>
                  </div>
                </div>
              </div>
            );
          }
        )}
      </div>

      {levelUpTier && (
        <LevelUpModal
          isOpen={Boolean(levelUpTier)}
          newTier={levelUpTier}
          onClose={() =>
            setLevelUpTier(null)
          }
        />
      )}

      <MissionDetailModal
        mission={selectedContract}
        onClose={() => setSelectedContract(null)}
        footer={
          selectedContract && (
            <button
              type="button"
              onClick={(event) => {
                const contract = selectedContract;
                const dialog = event.currentTarget.closest<HTMLElement>('[role="dialog"]');
                const rect = (dialog ?? event.currentTarget).getBoundingClientRect();
                void handleComplete(contract, {
                  fromModal: true,
                  origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
                });
              }}
              disabled={completingContractId !== null}
              className="w-full py-4 bg-tyto-violet hover:bg-tyto-violet-hover text-white font-black uppercase tracking-widest rounded-xl transition-all transform hover:scale-[1.02] active:scale-95 motion-reduce:transform-none shadow-[0_0_20px_rgba(140,4,236,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {completingContractId === selectedContract.id
                ? "FINALIZANDO..."
                : "FINALIZAR CONTRATO"}
            </button>
          )
        }
      />
    </>
  );
}