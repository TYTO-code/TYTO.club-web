import { db, auth } from "./firebase"; // Certifique-se de que o 'db' (Firestore) e 'auth' são exportados daqui
import { doc, runTransaction, increment } from "firebase/firestore";

/**
 * 🌍 1. APLICAÇÃO DE TAXA MENSAL
 * Desconta a taxa direto do saldo do usuário logado usando uma Transação segura.
 */
export const applyMonthlyFee = async (userId: string) => {
  const TAX_VALUE = 50; // 💰 Defina o valor da taxa mensal em Dracmas aqui
  const userDocRef = doc(db, "users", userId);

  try {
    // Usamos runTransaction para garantir que a leitura e escrita sejam atômicas (evita bugs de saldo)
    await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userDocRef);

      if (!userSnap.exists()) {
        throw new Error("Usuário não encontrado no banco de dados.");
      }

      const userData = userSnap.data();
      const currentSaldo = Number(userData.saldo) || 0;
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      // Evita cobrança duplicada caso o snapshot tente rodar de novo
      if (userData.lastMonthlyFee === currentMonth) {
        console.log("A taxa deste mês já foi cobrada anteriormente.");
        return;
      }

      // Se quiser bloquear quem não tem saldo:
      if (currentSaldo < TAX_VALUE) {
        throw new Error("Saldo insuficiente para o débito da taxa mensal.");
      }

      const novoSaldo = currentSaldo - TAX_VALUE;

      // Atualiza o saldo e registra o mês da cobrança
      transaction.update(userDocRef, {
        saldo: novoSaldo,
        lastMonthlyFee: currentMonth
      });
    });

    return { success: true, message: `Taxa de ${TAX_VALUE} cobrada com sucesso.` };
  } catch (error: any) {
    console.error("Erro ao aplicar taxa mensal no Firestore:", error);
    throw error;
  }
};

/**
 * 🛒 2. COMPRA DE ITENS NA LOJA
 * Deduz o valor do saldo do comprador se ele tiver saldo suficiente.
 */
export const purchaseItem = async (userId: string, itemId: string, price: number) => {
  const userDocRef = doc(db, "users", userId);

  try {
    await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userDocRef);

      if (!userSnap.exists()) {
        throw new Error("Usuário não encontrado.");
      }

      const currentSaldo = Number(userSnap.data().saldo) || 0;

      if (currentSaldo < price) {
        throw new Error("Saldo insuficiente para realizar esta compra.");
      }

      transaction.update(userDocRef, {
        saldo: currentSaldo - price
      });

      // Opcional: Se tiver uma coleção de inventário ou compras, salve aqui
      // const purchaseRef = doc(collection(db, "purchases"));
      // transaction.set(purchaseRef, { userId, itemId, price, date: new Date() });
    });

    return { success: true, message: "Compra realizada com sucesso!" };
  } catch (error: any) {
    console.error("Erro ao realizar compra:", error);
    throw error;
  }
};

/**
 * 💸 3. TRANSFERÊNCIA DE DRACMAS ENTRE MEMBROS
 * Tira saldo do remetente e envia para o destinatário em uma única operação segura.
 */
export const transferDracmas = async (toUserId: string, amount: number) => {
  const fromUserId = auth.currentUser?.uid;

  if (!fromUserId) {
    throw new Error("Você precisa estar autenticado para realizar uma transferência.");
  }

  if (fromUserId === toUserId) {
    throw new Error("Você não pode transferir dracmas para si mesmo.");
  }

  const fromUserRef = doc(db, "users", fromUserId);
  const toUserRef = doc(db, "users", toUserId);

  try {
    await runTransaction(db, async (transaction) => {
      const fromSnap = await transaction.get(fromUserRef);
      const toSnap = await transaction.get(toUserRef);

      if (!fromSnap.exists() || !toSnap.exists()) {
        throw new Error("Remetente ou destinatário não encontrado.");
      }

      const fromSaldo = Number(fromSnap.data().saldo) || 0;

      if (fromSaldo < amount) {
        throw new Error("Saldo insuficiente para a transferência.");
      }

      // Deduz do remetente
      transaction.update(fromUserRef, {
        saldo: fromSaldo - amount
      });

      // Adiciona ao destinatário
      transaction.update(toUserRef, {
        saldo: (Number(toSnap.data().saldo) || 0) + amount
      });
    });

    return { success: true, message: "Transferência concluída com sucesso!" };
  } catch (error: any) {
    console.error("Erro na transferência de fundos:", error);
    throw error;
  }
};