import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import type { StakingData, ContractCallResult, TransactionResult, TransactionOptions } from '../types/contracts';

export const useStaking = (): {
  data: ContractCallResult<StakingData>;
  stake: (amount: string, options?: TransactionOptions) => Promise<TransactionResult>;
  unstake: (amount: string, options?: TransactionOptions) => Promise<TransactionResult>;
  claimRewards: (options?: TransactionOptions) => Promise<TransactionResult>;
  exit: (options?: TransactionOptions) => Promise<TransactionResult>;
} => {
  const { contracts, account, isConnected } = useWeb3();
  const [data, setData] = useState<StakingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!isConnected || !account || !contracts.stakingRewards) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [
        stakedBalance,
        earnedRewards,
        totalStaked,
        rewardRate,
        rewardsDuration,
        periodFinish,
        stakingToken,
        rewardToken,
      ] = await Promise.all([
        contracts.stakingRewards.balanceOf(account),
        contracts.stakingRewards.earned(account),
        contracts.stakingRewards.totalSupply(),
        contracts.stakingRewards.rewardRate(),
        contracts.stakingRewards.rewardsDuration(),
        contracts.stakingRewards.periodFinish(),
        contracts.stakingRewards.stakingToken(),
        contracts.stakingRewards.rewardToken(),
      ]);

      setData({
        stakedBalance: ethers.formatEther(stakedBalance),
        earnedRewards: ethers.formatEther(earnedRewards),
        totalStaked: ethers.formatEther(totalStaked),
        rewardRate: ethers.formatEther(rewardRate),
        rewardsDuration: rewardsDuration.toString(),
        periodFinish: periodFinish.toString(),
        stakingToken,
        rewardToken,
      });
    } catch (err: any) {
      console.error('Error fetching staking data:', err);
      setError({
        code: err.code || 'UNKNOWN_ERROR',
        message: err.message || 'Failed to fetch staking data',
        reason: err.reason,
      });
    } finally {
      setLoading(false);
    }
  }, [isConnected, account, contracts.stakingRewards]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stake = async (amount: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.stakingRewards) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Staking contract not available' },
        success: false,
      };
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await contracts.stakingRewards.stake(amountWei, options || {});
      
      // Wait for transaction confirmation
      await tx.wait();
      
      // Refresh data after transaction
      await fetchData();
      
      return {
        hash: tx.hash,
        loading: false,
        error: null,
        success: true,
      };
    } catch (err: any) {
      return {
        hash: null,
        loading: false,
        error: {
          code: err.code || 'TRANSACTION_FAILED',
          message: err.message || 'Staking failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const unstake = async (amount: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.stakingRewards) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Staking contract not available' },
        success: false,
      };
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await contracts.stakingRewards.withdraw(amountWei, options || {});
      
      // Wait for transaction confirmation
      await tx.wait();
      
      // Refresh data after transaction
      await fetchData();
      
      return {
        hash: tx.hash,
        loading: false,
        error: null,
        success: true,
      };
    } catch (err: any) {
      return {
        hash: null,
        loading: false,
        error: {
          code: err.code || 'TRANSACTION_FAILED',
          message: err.message || 'Unstaking failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const claimRewards = async (options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.stakingRewards) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Staking contract not available' },
        success: false,
      };
    }

    try {
      const tx = await contracts.stakingRewards.getReward(options || {});
      
      // Wait for transaction confirmation
      await tx.wait();
      
      // Refresh data after transaction
      await fetchData();
      
      return {
        hash: tx.hash,
        loading: false,
        error: null,
        success: true,
      };
    } catch (err: any) {
      return {
        hash: null,
        loading: false,
        error: {
          code: err.code || 'TRANSACTION_FAILED',
          message: err.message || 'Claiming rewards failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const exit = async (options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.stakingRewards) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Staking contract not available' },
        success: false,
      };
    }

    try {
      const tx = await contracts.stakingRewards.exit(options || {});
      
      // Wait for transaction confirmation
      await tx.wait();
      
      // Refresh data after transaction
      await fetchData();
      
      return {
        hash: tx.hash,
        loading: false,
        error: null,
        success: true,
      };
    } catch (err: any) {
      return {
        hash: null,
        loading: false,
        error: {
          code: err.code || 'TRANSACTION_FAILED',
          message: err.message || 'Exit failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  return {
    data: {
      data,
      loading,
      error,
      refetch: fetchData,
    },
    stake,
    unstake,
    claimRewards,
    exit,
  };
};