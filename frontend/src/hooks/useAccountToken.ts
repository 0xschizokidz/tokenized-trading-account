import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import type { AccountTokenData, ContractCallResult, TransactionResult, TransactionOptions } from '../types/contracts';

export const useAccountToken = (): {
  data: ContractCallResult<AccountTokenData>;
  transfer: (to: string, amount: string, options?: TransactionOptions) => Promise<TransactionResult>;
  approve: (spender: string, amount: string, options?: TransactionOptions) => Promise<TransactionResult>;
  getAllowance: (owner: string, spender: string) => Promise<string>;
} => {
  const { contracts, account, isConnected } = useWeb3();
  const [data, setData] = useState<AccountTokenData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!isConnected || !account || !contracts.accountToken) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [balance, totalSupply, decimals, name, symbol] = await Promise.all([
        contracts.accountToken.balanceOf(account),
        contracts.accountToken.totalSupply(),
        contracts.accountToken.decimals(),
        contracts.accountToken.name(),
        contracts.accountToken.symbol(),
      ]);

      setData({
        balance: ethers.formatEther(balance),
        totalSupply: ethers.formatEther(totalSupply),
        decimals: Number(decimals),
        name,
        symbol,
      });
    } catch (err: any) {
      console.error('Error fetching account token data:', err);
      setError({
        code: err.code || 'UNKNOWN_ERROR',
        message: err.message || 'Failed to fetch account token data',
        reason: err.reason,
      });
    } finally {
      setLoading(false);
    }
  }, [isConnected, account, contracts.accountToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const transfer = async (to: string, amount: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.accountToken) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Account token contract not available' },
        success: false,
      };
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await contracts.accountToken.transfer(to, amountWei, options || {});
      
      // Refresh data after transaction
      await tx.wait();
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
          message: err.message || 'Transfer failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const approve = async (spender: string, amount: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.accountToken) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Account token contract not available' },
        success: false,
      };
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await contracts.accountToken.approve(spender, amountWei, options || {});
      
      await tx.wait();
      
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
          message: err.message || 'Approval failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const getAllowance = async (owner: string, spender: string): Promise<string> => {
    if (!contracts.accountToken) {
      throw new Error('Account token contract not available');
    }

    try {
      const allowance = await contracts.accountToken.allowance(owner, spender);
      return ethers.formatEther(allowance);
    } catch (err: any) {
      console.error('Error getting allowance:', err);
      throw err;
    }
  };

  return {
    data: {
      data,
      loading,
      error,
      refetch: fetchData,
    },
    transfer,
    approve,
    getAllowance,
  };
};