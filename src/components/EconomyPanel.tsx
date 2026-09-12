import { MONTHLY_FEE, CHARGE_DAY } from "../constants/economy";
import { Coins } from "lucide-react";
import TransactionHistory from "../components/TransactionHistory";
import { useTransactions } from "../hooks/useTransactions";
import DonateModal from "./DonateModal";

interface EconomyPanelProps {
  dracmas: number;
  lastMonthlyFee?: string;
  userId: string;
  userName?: string;
}

export default function EconomyPanel({
  dracmas,
  lastMonthlyFee,
  userId,
  userName,
}: EconomyPanelProps) {
  const { transactions, loading, error, refreshTransactions } = useTransactions();

  const today = new Date();

  const nextCharge = new Date(
    today.getFullYear(),
    today.getMonth(),
    CHARGE_DAY
  );

  if (today.getDate() > CHARGE_DAY) {
    nextCharge.setMonth(nextCharge.getMonth() + 1);
  }

  const daysRemaining = Math.max(
    0,
    Math.ceil(
      (nextCharge.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );

  const formattedLastFee = lastMonthlyFee
    ? new Date(`${lastMonthlyFee}-01`)
        .toLocaleDateString("pt-BR", {
          month: "long",
          year: "numeric",
        })
        .replace(/^./, (character) => character.toUpperCase())
    : "Nenhuma";

  return (
    <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5 h-[600px] flex flex-col">
      <div className="flex items-center gap-2 mb-6 shrink-0">
        <Coins className="text-yellow-500 w-5 h-5" />

        <h3 className="text-sm font-bold text-yellow-500/80 uppercase tracking-widest">
          Dracmas
        </h3>
      </div>

      <div className="shrink-0 space-y-4">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-widest">
            Saldo Atual
          </p>

          <p className="text-3xl font-black text-yellow-500">
            {dracmas.toLocaleString("pt-BR")} Ð
          </p>
        </div>

        <DonateModal
          currentUserId={userId}
          currentUserName={userName}
          currentBalance={dracmas}
          onDonationSuccess={refreshTransactions}
        />

        <div className="border-t border-white/5 pt-4 space-y-2.5 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wide text-slate-400">Taxa Mensal</span>
            <span className="font-bold text-slate-200">{MONTHLY_FEE} Ð</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wide text-slate-400">Última Cobrança</span>
            <span className="font-bold text-slate-200">{formattedLastFee}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wide text-slate-400">Próxima Cobrança</span>
            <span className="font-bold text-slate-200">
              {nextCharge.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wide text-slate-400">Tempo Restante</span>
            <span className="font-bold text-[#8C04EC]">{daysRemaining} dias</span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 pt-4 mt-4 flex-1 min-h-0 flex flex-col">
        <h4 className="text-xs uppercase tracking-widest text-slate-400 mb-3 shrink-0">
          Histórico Recente
        </h4>

        <div className="overflow-y-auto flex-1 pr-1 -mr-1">
          <TransactionHistory
            transactions={transactions}
            currentUserId={userId}
            loading={loading}
          />
          {error && (
            <p className="mt-2 text-xs text-red-400">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}