export interface WalletInfo {
  publicKey: string;
  name: string;
  icon?: string;
  isConnected: boolean;
}

export interface TransactionStatus {
  id: string;
  status: 'pending' | 'success' | 'failed';
  amount?: number;
  from?: string;
  timestamp: number;
  hash?: string;
}

export interface CrowdfundingCampaign {
  id: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  deadline: number;
  creator: string;
  contractAddress: string;
  isActive: boolean;
  donors: Donor[];
  milestones: Milestone[];
}

export interface Donor {
  address: string;
  amount: number;
  timestamp: number;
  transactionHash: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  targetAmount: number;
  isCompleted: boolean;
  completedAt?: number;
}

export interface WalletError {
  type: 'WALLET_NOT_FOUND' | 'TRANSACTION_REJECTED' | 'INSUFFICIENT_BALANCE' | 'NETWORK_ERROR';
  message: string;
  code?: string;
}

export interface StellarNetwork {
  network: 'mainnet' | 'testnet' | 'futurenet';
  passphrase: string;
  rpcUrl: string;
}

export interface ContractCallParams {
  contractAddress: string;
  method: string;
  args?: any[];
  amount?: number;
}

export interface EventData {
  type: 'donation' | 'milestone_reached' | 'campaign_completed';
  data: any;
  timestamp: number;
}
