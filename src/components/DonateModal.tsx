import { useState } from "react";
import { transferDracmas } from "../services/economyService";
import { createNotification } from "../services/notificationService";
import { useUsers } from "../hooks/useUsers";
import { useAlertModal } from "./AlertModalProvider";

interface DonateModalProps {
  currentUserId: string;
  currentUserName?: string;
  currentBalance: number;
  onDonationSuccess?: () => void | Promise<void>;
}

export default function DonateModal({
    currentUserId,
    currentUserName,
    currentBalance,
    onDonationSuccess,
}: DonateModalProps) {
    
    const { users } = useUsers(currentUserId);
    const { showAlert, showConfirm } = useAlertModal();
    const [selectedUser, setSelectedUser] = useState("");
    const [search, setSearch] = useState("");
    const [amount, setAmount] = useState(0);
    const [open, setOpen] = useState(false);

    const filteredUsers = users.filter(user =>
        user.name?.toLowerCase().includes(search.toLowerCase())
    );

    const selectedUserData = users.find(u => u.uid === selectedUser);

    const handleDonate = async () => {
        if (!selectedUser) {
            showAlert("Selecione um usuário.", { type: "warning" });
            return;
        }

        if (amount <= 0) {
            showAlert("Informe um valor válido.", { type: "warning" });
            return;
        }

        if (amount > currentBalance) {
            showAlert("Você não possui dracmas suficientes.", { type: "warning" });
            return;
        }

        try{
            const confirmed = await showConfirm(
                `Deseja doar ${amount} Ð para ${selectedUserData?.name}?`,
                { title: "Confirmar doação", confirmLabel: "Doar" }
            );

        if (!confirmed) {
        return;
        }


        await transferDracmas(
            selectedUser,
            amount
        );

        try {
            await createNotification({
                userId: selectedUser,
                title: "Dracmas recebidos",
                message: `Você recebeu ${amount} Ð de ${currentUserName || "um membro"}.`,
                type: "success",
            });
        } catch (notificationError) {
            console.error("Erro ao notificar recebimento de Dracmas:", notificationError);
        }

        await onDonationSuccess?.();

        showAlert("Doação realizada!", { type: "success" });
        setOpen(false);
        setAmount(0);
        setSelectedUser("");
        setSearch("");
        } catch (error: unknown) {
        const message =
            error instanceof Error
            ? error.message
            : "Erro ao realizar doação.";

        showAlert(message, { type: "error" });
        console.error(error);
        }
    };

    const inputClass =
        "w-full bg-black/40 border border-white/10 rounded-lg text-sm text-slate-100 h-11 px-3 outline-none transition-colors focus:border-yellow-500/50 placeholder-slate-600";

    if (!open) {
        return (
        <button
            onClick={() => setOpen(true)}
            className="w-full h-11 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors hover:bg-yellow-500/20"
        >
            Doar Dracmas
        </button>
        );
    }

    return (
        <div className="space-y-3">

            <div className="relative">
            <input
                type="text"
                placeholder="Buscar usuário..."
                value={search}
                onChange={(e) => {
                setSearch(e.target.value);
                setSelectedUser("");
                }}
                className={inputClass}
            />

            {search.length > 0 && !selectedUser && (
                <div className="absolute z-50 top-full left-0 w-full mt-1 bg-slate-900 border border-white/10 rounded-lg shadow-xl shadow-black/40 max-h-48 overflow-y-auto">
                {filteredUsers.length === 0 ? (
                    <div className="p-3 text-slate-500 text-sm">
                    Nenhum usuário encontrado
                    </div>
                ) : (
                    filteredUsers.map((user) => (
                    <button
                        key={user.uid}
                        type="button"
                        onClick={() => {
                        setSelectedUser(user.uid);
                        setSearch(user.name);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-white/5 transition-colors"
                    >
                        <div className="font-medium text-slate-100">
                        {user.name}
                        </div>

                        <div className="text-xs text-slate-400">
                        {user.dracmas.toLocaleString("pt-BR")} Ð
                        </div>
                    </button>
                    ))
                )}
                </div>
            )}
            </div>

            {selectedUserData && (
            <div className="bg-black/20 border border-white/5 rounded-lg p-3">
                <p className="font-bold text-white">
                {selectedUserData.name}
                </p>

                <p className="text-yellow-500 text-sm">
                Saldo: {selectedUserData.dracmas.toLocaleString("pt-BR")} Ð
                </p>
            </div>
            )}

            <input
            type="number"
            min="1"
            max={currentBalance}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className={inputClass}
            placeholder="Quantidade"
            />

            <button
            onClick={handleDonate}
            disabled={
                !selectedUser ||
                amount <= 0 ||
                amount > currentBalance
            }
            className="w-full h-11 bg-green-600 hover:bg-green-500 rounded-lg font-bold uppercase text-xs tracking-widest text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
            Confirmar Doação
            </button>

            <button
            onClick={() => setOpen(false)}
            className="w-full h-11 border border-white/10 rounded-lg text-slate-300 font-bold uppercase text-xs tracking-widest transition-colors hover:bg-white/5"
            >
            Cancelar
            </button>

        </div>
    );
}
