import {
  ArrowUpRight,
  ArrowDownLeft,
  Receipt,
} from "lucide-react";

import type {
  EconomyTransaction,
} from "../services/economyService";
import { usePagination } from "../hooks/usePagination";
import PaginationControls from "./PaginationControls";

const TRANSACTION_HISTORY_PAGE_SIZE = 5;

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
  const sortedTransactions = [...transactions].sort(
    (first, second) => getTransactionTime(second) - getTransactionTime(first)
  );
  const { page, totalPages, pageItems, goNext, goPrev } = usePagination(sortedTransactions, TRANSACTION_HISTORY_PAGE_SIZE);

  if (loading) {
    return (
      <p className="text-xs text-slate-500">
        Carregando transações...
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {sortedTransactions.length === 0 ? (
        <p className="text-xs text-slate-500">
          Nenhuma transação encontrada.
        </p>
      ) : (
        <>
        {pageItems.map((transaction) => {
          const isSent =
            transaction.fromId === currentUserId;

          const isFee =
            transaction.type ===
            "maintenance_fee";

          return (
            <div
              key={transaction.id}
              className="flex items-center justify-between text-xs bg-black/20 border border-white/5 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                {isFee ? (
                  <Receipt className="w-4 h-4 text-red-400 shrink-0" />
                ) : isSent ? (
                  <ArrowUpRight className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <ArrowDownLeft className="w-4 h-4 text-green-400 shrink-0" />
                )}

                <span className="text-slate-300 truncate">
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
                    ? "text-red-400 font-bold shrink-0 ml-2"
                    : "text-green-400 font-bold shrink-0 ml-2"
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
        })}
        <PaginationControls page={page} totalPages={totalPages} onPrev={goPrev} onNext={goNext} />
        </>
      )}
    </div>
  );
}