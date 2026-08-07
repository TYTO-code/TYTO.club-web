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

    if (!open) {
        return (
        <button
            onClick={() => setOpen(true)}
            className="w-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 py-2 rounded-lg font-bold hover:bg-yellow-500/20"
        >
            Doar Dracmas
        </button>
        );
    }

    return (
        <div className="space-y-4">

            <div className="relative">
            <input
                type="text"
                placeholder="Buscar usuário..."
                value={search}
                onChange={(e) => {
                setSearch(e.target.value);
                setSelectedUser("");
                }}
                className="w-full bg-black/30 border border-white/10 rounded-lg p-2"
            />

            {search.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-slate-900 border border-white/10 rounded-lg max-h-48 overflow-y-auto">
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
                        <div className="font-medium">
                        {user.name}
                        </div>

                        <div className="text-xs text-slate-400">
                        {user.dracmas} Ð
                        </div>
                    </button>
                    ))
                )}
                </div>
            )}
            </div>

            {selectedUserData && (
            <div className="bg-black/20 rounded-lg p-3">
                <p className="font-bold">
                {selectedUserData.name}
                </p>

                <p className="text-yellow-500">
                Saldo: {selectedUserData.dracmas} Ð
                </p>
            </div>
            )}

            <input
            type="number"
            min="1"
            max={currentBalance}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full bg-black/30 border border-white/10 rounded-lg p-2"
            placeholder="Quantidade"
            />

            <button
            onClick={handleDonate}
            disabled={
                !selectedUser ||
                amount <= 0 ||
                amount > currentBalance
            }
            className="w-full bg-green-600 hover:bg-green-500 py-2 rounded-lg font-bold disabled:opacity-50"
            >
            Confirmar Doação
            </button>

            <button
            onClick={() => setOpen(false)}
            className="w-full border border-white/10 py-2 rounded-lg"
            >
            Cancelar
            </button>

        </div>
    );
}
