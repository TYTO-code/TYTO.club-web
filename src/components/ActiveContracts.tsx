import { CheckCircle2, AlertCircle, Zap } from 'lucide-react'; // Removed unused 'Clock'
import { useActiveContracts } from '../hooks/useActiveContracts';
import { completeContract } from '../services/missionService';

interface ActiveContractsProps {
  userId: string;
}

export default function ActiveContracts({ userId }: ActiveContractsProps) {
  const { activeContracts, loading } = useActiveContracts(userId);

  // Added type 'any' to contract and fixed 'user' reference to use 'userId' from props
  const handleComplete = async (contract: any) => {
    try {
      await completeContract(
        contract.id, 
        userId, // Using the userId passed via props
        contract.rewardXp || 0, // Using rewardXp to match your JSX logic
        contract.rewardDracmas || 0
      );
    } catch (error) {
      console.error("Failed to complete contract:", error);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-32 flex items-center justify-center bg-black/40 border border-white/5 rounded-xl">
        <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (activeContracts.length === 0) {
    return (
      <div className="w-full p-6 flex flex-col items-center justify-center bg-black/40 border border-white/5 border-dashed rounded-xl text-center">
        <AlertCircle className="w-8 h-8 text-slate-600 mb-3" />
        <h3 className="text-slate-400 font-bold uppercase tracking-widest text-sm mb-1">No Active Contracts</h3>
        <p className="text-xs text-slate-500">Visit the Mission Board to accept new challenges.</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {activeContracts.map((contract) => (
        <div 
          key={contract.id} 
          className="relative overflow-hidden bg-gradient-to-r from-[#0b0e17] to-slate-900 border border-cyan-500/30 rounded-xl p-5 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl -mr-10 -mt-10"></div>

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold">
                  Active Contract
                </span>
              </div>
              <h3 className="text-lg font-black text-white">{contract.title}</h3>
              
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1.5 bg-black/50 px-2.5 py-1 rounded-md border border-white/5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Reward:</span>
                  <span className="text-xs text-yellow-500 font-black">{contract.rewardXp} XP</span>
                  <span className="text-xs text-slate-600">•</span>
                  <span className="text-xs text-emerald-400 font-black">{contract.rewardDracmas} Ð</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 mt-4 md:mt-0">
              <button 
                // FIXED: Changed handleCompleteMission to handleComplete
                // and passed the whole contract object
                onClick={() => handleComplete(contract)}
                className="group flex items-center gap-2 px-5 py-2.5 bg-cyan-500/10 hover:bg-cyan-500 hover:text-white text-cyan-400 border border-cyan-500/50 rounded-lg transition-all font-bold uppercase tracking-widest text-xs"
              >
                <CheckCircle2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                Complete
              </button>
            </div>
            
          </div>
        </div>
      ))}
    </div>
  );
}
