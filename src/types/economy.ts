export type TransactionType = 'mission_reward' | 'p2p_transfer' | 'purchase' | 'staking';


export interface DracmaTransaction {
  id: string;
  amount: number;
  type: TransactionType;
  timestamp: Date;
  description: string;
  status: 'completed' | 'pending' | 'failed';
}
