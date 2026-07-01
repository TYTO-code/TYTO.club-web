import { 
  doc, 
  increment, 
  collection, 
  addDoc, 
  serverTimestamp, 
  runTransaction, 
  query, 
  where, 
  getDocs,
  getDoc, // 🌟 Adicionado para buscar o contrato antes da transação
  arrayUnion 
} from 'firebase/firestore';
import { db } from './firebase';
import { getUserTier } from '../constants/tiers';

export const acceptMission = async (mission: any, userId: string) => {
  try {
    if (!mission || !mission.id) {
      console.error("🚫 Erro: O objeto da missão ou o mission.id está indefinido!", mission);
      throw new Error("Dados da missão inválidos.");
    }
    if (!userId) {
      console.error("🚫 Erro: O userId está indefinido! Usuário pode não estar logado.");
      throw new Error("Usuário não autenticado.");
    }

    console.log("Tentando aceitar missão:", { missionId: mission.id, userId });

    const userMissionsRef = collection(db, 'user_missions');
    
    const duplicateQuery = query(
      userMissionsRef, 
      where('userId', '==', userId), 
      where('missionId', '==', mission.id),
      where('status', '==', 'active')
    );
    
    const existingMissions = await getDocs(duplicateQuery);
    if (!existingMissions.empty) {
      throw new Error("Você já possui este contrato ativo em seu terminal.");
    }

    await addDoc(userMissionsRef, {
      userId,
      missionId: mission.id,
      title: mission.title,
      category: mission.category || 'General', 
      rewardXp: Number(mission.rewardXp),
      rewardDracmas: Number(mission.rewardDracmas),
      status: 'active',
      acceptedAt: serverTimestamp(),
    });
    
    return { success: true };
  } catch (error) {
    console.error("Erro ao aceitar a missão:", error);
    throw error;
  }
};

export const createMissionWithRewardPool = async (missionData: any, leaderId: string, rewardDracmas: number) => {
  if (!leaderId) {
    throw new Error('Líder não autenticado.');
  }

  if (!rewardDracmas || rewardDracmas <= 0) {
    throw new Error('Defina um valor de recompensa em Dracmas maior que zero para o pool.');
  }

  const leaderRef = doc(db, 'users', leaderId);
  const missionsRef = collection(db, 'missions');
  const newMissionRef = doc(missionsRef);

  return await runTransaction(db, async (transaction) => {
    const leaderSnap = await transaction.get(leaderRef);
    if (!leaderSnap.exists()) {
      throw new Error('Dados do líder não encontrados.');
    }

    const leaderData = leaderSnap.data();
    const currentBalance = Number(leaderData?.dracmas || 0);

    if (currentBalance < rewardDracmas) {
      throw new Error('Saldo insuficiente para financiar o pool de recompensa.');
    }

    transaction.update(leaderRef, {
      dracmas: increment(-rewardDracmas),
      updatedAt: serverTimestamp()
    });

    transaction.set(newMissionRef, {
      ...missionData,
      rewardDracmas,
      rewardPool: rewardDracmas,
      donatedBy: leaderId,
      status: 'open',
      createdAt: missionData.createdAt || serverTimestamp()
    });

    return { success: true, missionId: newMissionRef.id };
  });
};

export const completeContract = async (userMissionId: string, userId: string, xp: number, dracmas: number) => {
  try {
    const userMissionRef = doc(db, 'user_missions', userMissionId);
    
    // 1. Busca o contrato individual primeiro para descobrir o 'missionId' global
    const userMissionSnap = await getDoc(userMissionRef);
    if (!userMissionSnap.exists()) throw new Error("Contrato de missão não encontrado.");
    
    const missionData = userMissionSnap.data();
    const globalMissionId = missionData.missionId;

    // 2. Busca todos os contratos ativos desta mesma missão (de qualquer usuário, inclusive o atual)
    const userMissionsRef = collection(db, 'user_missions');
    const activeContractsQuery = query(
      userMissionsRef,
      where('missionId', '==', globalMissionId),
      where('status', '==', 'active')
    );
    const activeContractsSnap = await getDocs(activeContractsQuery);

    // 3. Inicia a transação atômica
    const result = await runTransaction(db, async (transaction) => {
      const userRef = doc(db, 'users', userId);
      const globalMissionRef = doc(db, 'missions', globalMissionId);

      // Validação de corrida (Race Condition)
      const globalMissionSnap = await transaction.get(globalMissionRef);
      if (!globalMissionSnap.exists()) throw new Error("Missão global não encontrada.");
      const globalData = globalMissionSnap.data();

      if (globalData.completedBy || globalData.status === 'completed') {
        throw new Error(`Tarde demais! A recompensa desta missão já foi reivindicada por ${globalData.completedBy?.name || 'outro membro'}.`);
      }

      // Busca os dados do usuário para atualizar XP/Tier
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error("Usuário não encontrado no banco de dados.");
      const currentData = userSnap.data();
      
      const userName = currentData.name || currentData.displayName || 'Membro Anônimo';
      const newTotalXp = (currentData.xp || 0) + xp;
      const newTierConfig = getUserTier(newTotalXp);

      // A. Atualiza a missão global no mural travando ela e registrando o vencedor
      transaction.update(globalMissionRef, {
        status: 'completed',
        completedBy: {
          userId: userId,
          name: userName
        },
        completedAt: serverTimestamp()
      });

      // B. 🌟 FAXINA TOTAL: Deleta os contratos ativos de TODOS os membros do banco
      // Isso inclui o do vencedor e o dos rivais, limpando o dashboard de todo mundo.
      activeContractsSnap.forEach((contractDoc) => {
        transaction.delete(contractDoc.ref);
      });

      // C. Entrega as recompensas ao vencedor e salva o ID no histórico dele
      transaction.update(userRef, {
        xp: increment(xp),
        dracmas: increment(dracmas || 0),
        tier: newTierConfig.label,
        level: newTierConfig.level,
        completedMissions: arrayUnion(globalMissionId), // Histórico garantido aqui
        updatedAt: serverTimestamp()
      });

      return { leveledUp: currentData.tier !== newTierConfig.label, newTier: newTierConfig.label };
    });

    return { success: true, ...result };
  } catch (error) {
    console.error("Erro na transação de conclusão:", error);
    throw error;
  }
};
