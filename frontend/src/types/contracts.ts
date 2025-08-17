// TypeScript interfaces for contract interactions

export interface AccountTokenData {
  balance: string;
  totalSupply: string;
  decimals: number;
  name: string;
  symbol: string;
}

export interface VaultData {
  totalAssets: string;
  totalSupply: string;
  userShares: string;
  userAssets: string;
  depositFee: string;
  redemptionFee: string;
  sharePrice: string;
}

export interface StakingData {
  stakedBalance: string;
  earnedRewards: string;
  totalStaked: string;
  rewardRate: string;
  rewardsDuration: string;
  periodFinish: string;
  stakingToken: string;
  rewardToken: string;
}

export interface TransactionData {
  hash: string;
  type: 'deposit' | 'redeem' | 'stake' | 'unstake' | 'claim' | 'transfer';
  amount: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  gasUsed?: string;
  gasPrice?: string;
}

export interface FeeData {
  depositFee: string;
  redemptionFee: string;
}

export interface ContractError {
  code: string;
  message: string;
  reason?: string;
}

export interface TransactionOptions {
  gasLimit?: string;
  gasPrice?: string;
  value?: string;
}

export interface ContractCallResult<T> {
  data: T | null;
  loading: boolean;
  error: ContractError | null;
  refetch: () => Promise<void>;
}

export interface TransactionResult {
  hash: string | null;
  loading: boolean;
  error: ContractError | null;
  success: boolean;
}