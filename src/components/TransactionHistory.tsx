import { ArrowUpRight, ArrowDownLeft, Receipt } from "lucide-react";

interface TransactionHistoryProps {
  transactions: any[];
  currentUserId: string;
}

export default function TransactionHistory({
  transactions,
  currentUserId,
}: TransactionHistoryProps) {
  const recentTransactions = [...transactions]
    .sort((a, b) => {
      const aTime = a.timestamp?.seconds ?? 0;
      const bTime = b.timestamp?.seconds ?? 0;

      return bTime - aTime;
    })
    .slice(0, 5);

  return (
    <div className="border-t border-white/5 pt-4">
      <div className="space-y-2">
        {recentTransactions.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma transação encontrada.
          </p>
        ) : (
          recentTransactions.map((tx) => {
            const isSent = tx.fromId === currentUserId;
            const isFee = tx.type === "maintenance_fee";

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between text-xs bg-black/20 rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  {tx.type === "maintenance_fee" ? (
                    <Receipt className="w-4 h-4 text-red-400" />
                  ) : isSent ? (
                    <ArrowUpRight className="w-4 h-4 text-red-400" />
                  ) : (
                    <ArrowDownLeft className="w-4 h-4 text-green-400" />
                  )}

                  <span>
                    {tx.type === "maintenance_fee"
                      ? "Taxa mensal"
                      : isSent
                      ? "Doação enviada"
                      : "Doação recebida"}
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
                  {tx.amount} Ð
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}