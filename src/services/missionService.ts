import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from './firebase';


export const acceptMission = async (userId: string, mission: any) => {
  try {
    const userMissionId = `${userId}_${mission.id}`;
    const userMissionRef = doc(db, 'user_missions', userMissionId);

    const docSnap = await getDoc(userMissionRef);
    if (docSnap.exists()) {
      throw new Error("Mission already accepted!");
    }

    await setDoc(userMissionRef, {
      userId,
      missionId: mission.id,
      title: mission.title,
      rewardXp: mission.rewardXp,
      rewardDracmas: mission.rewardDracmas,
      startedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error accepting mission:", error);
    throw error;
  }
};


export const completeContract = async (userMissionId: string) => {
  try {
    const userMissionRef = doc(db, 'user_missions', userMissionId);
    
    await updateDoc(userMissionRef, {
      status: 'completed',
      completedAt: new Date()
    });

    return { success: true };
  } catch (error) {
    console.error("Error completing contract:", error);
    throw error;
  }
};
