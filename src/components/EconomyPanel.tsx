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
      <div className="flex items-center gap-2 mb-6">
        <Coins className="text-yellow-500 w-5 h-5" />

        <h3 className="text-sm font-bold text-yellow-500/80 uppercase tracking-widest">
          Dracmas
        </h3>
      </div>

      <div className="space-y-4 overflow-y-auto flex-1 pr-1">
        <div>
          <p className="text-xs text-slate-400 uppercase">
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

        <div className="border-t border-white/5 pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Taxa Mensal</span>
            <span>{MONTHLY_FEE} Ð</span>
          </div>

          <div className="flex justify-between">
            <span>Última Cobrança</span>
            <span>{formattedLastFee}</span>
          </div>

          <div className="flex justify-between">
            <span>Próxima Cobrança</span>
            <span>
              {nextCharge.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          <div className="border-t border-white/5 pt-4 mt-4">
            <h4 className="text-xs uppercase tracking-widest text-slate-400 mb-3">
              Histórico Recente
            </h4>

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

          <div className="flex justify-between text-cyan-400">
            <span>Tempo Restante</span>
            <span>{daysRemaining} dias</span>
          </div>
        </div>
      </div>
    </section>
  );
}