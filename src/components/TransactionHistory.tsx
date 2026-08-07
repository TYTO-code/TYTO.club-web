import {
  ArrowUpRight,
  ArrowDownLeft,
  Receipt,
} from "lucide-react";

import type {
  EconomyTransaction,
} from "../services/economyService";

interface TransactionHistoryProps {
  transactions: EconomyTransaction[];
  currentUserId: string;
  loading?: boolean;
}

function getTransactionTime(
  transaction: EconomyTransaction
): number {
  const timestamp = transaction.timestamp;

  if (!timestamp) {
    return 0;
  }

  if (
    typeof timestamp._seconds === "number"
  ) {
    return timestamp._seconds * 1000;
  }

  if (
    typeof timestamp.seconds === "number"
  ) {
    return timestamp.seconds * 1000;
  }

  return 0;
}

export default function TransactionHistory({
  transactions,
  currentUserId,
  loading = false,
}: TransactionHistoryProps) {
  if (loading) {
    return (
      <p className="text-xs text-slate-500">
        Carregando transações...
      </p>
    );
  }

  const recentTransactions = [...transactions]
    .sort(
      (first, second) =>
        getTransactionTime(second) -
        getTransactionTime(first)
    )
    .slice(0, 4);

  return (
    <div className="border-t border-white/5 pt-4">
      <div className="space-y-2">
        {recentTransactions.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma transação encontrada.
          </p>
        ) : (
          recentTransactions.map((transaction) => {
            const isSent =
              transaction.fromId === currentUserId;

            const isFee =
              transaction.type ===
              "maintenance_fee";

            return (
              <div
                key={transaction.id}
                className="flex items-center justify-between text-xs bg-black/20 rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  {isFee ? (
                    <Receipt className="w-4 h-4 text-red-400" />
                  ) : isSent ? (
                    <ArrowUpRight className="w-4 h-4 text-red-400" />
                  ) : (
                    <ArrowDownLeft className="w-4 h-4 text-green-400" />
                  )}

                  <span>
                    {isFee
                      ? "Taxa mensal"
                      : transaction.type ===
                          "purchase"
                        ? "Compra realizada"
                        : isSent
                          ? transaction.toName
                            ? `Transação para ${transaction.toName}`
                            : "Transação enviada"
                          : transaction.fromName
                            ? `Transação de ${transaction.fromName}`
                            : "Transação recebida"}
                  </span>
                </div>

                <span
                  className={
                    isFee || isSent
                      ? "text-red-400 font-bold"
                      : "text-green-400 font-bold"
                  }
                >
                  {isFee || isSent ? "-" : "+"}
                  {transaction.amount.toLocaleString(
                    "pt-BR"
                  )}{" "}
                  Ð
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}