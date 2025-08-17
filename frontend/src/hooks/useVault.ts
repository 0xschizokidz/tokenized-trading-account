import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import type { VaultData, ContractCallResult, TransactionResult, TransactionOptions } from '../types/contracts';

export const useVault = (): {
  data: ContractCallResult<VaultData>;
  deposit: (amount: string, options?: TransactionOptions) => Promise<TransactionResult>;
  redeem: (shares: string, options?: TransactionOptions) => Promise<TransactionResult>;
  previewDeposit: (amount: string) => Promise<string>;
  previewRedeem: (shares: string) => Promise<string>;
} => {
  const { contracts, account, isConnected } = useWeb3();
  const [data, setData] = useState<VaultData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!isConnected || !account || !contracts.vault) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [totalAssets, totalSupply, userShares, depositFee, redemptionFee] = await Promise.all([
        contracts.vault.totalAssets(),
        contracts.vault.totalSupply(),
        contracts.vault.balanceOf(account),
        contracts.vault.getDepositFee(),
        contracts.vault.getRedemptionFee(),
      ]);

      // Convert user shares to assets
      const userAssets = userShares > 0n 
        ? await contracts.vault.convertToAssets(userShares)
        : 0n;

      // Calculate share price (assets per share)
      const sharePrice = totalSupply > 0n 
        ? (totalAssets * ethers.parseEther('1')) / totalSupply
        : ethers.parseEther('1');

      setData({
        totalAssets: ethers.formatEther(totalAssets),
        totalSupply: ethers.formatEther(totalSupply),
        userShares: ethers.formatEther(userShares),
        userAssets: ethers.formatEther(userAssets),
        depositFee: ethers.formatUnits(depositFee, 4), // Fee is in basis points (10000 = 100%)
        redemptionFee: ethers.formatUnits(redemptionFee, 4),
        sharePrice: ethers.formatEther(sharePrice),
      });
    } catch (err: any) {
      console.error('Error fetching vault data:', err);
      setError({
        code: err.code || 'UNKNOWN_ERROR',
        message: err.message || 'Failed to fetch vault data',
        reason: err.reason,
      });
    } finally {
      setLoading(false);
    }
  }, [isConnected, account, contracts.vault]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const deposit = async (amount: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.vault) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Vault contract not available' },
        success: false,
      };
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await contracts.vault.deposit(amountWei, options || {});
      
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
          message: err.message || 'Deposit failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const redeem = async (shares: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.vault) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Vault contract not available' },
        success: false,
      };
    }

    try {
      const sharesWei = ethers.parseEther(shares);
      const tx = await contracts.vault.redeem(sharesWei, options || {});
      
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
          message: err.message || 'Redemption failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const previewDeposit = async (amount: string): Promise<string> => {
    if (!contracts.vault) {
      throw new Error('Vault contract not available');
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const shares = await contracts.vault.previewDeposit(amountWei);
      return ethers.formatEther(shares);
    } catch (err: any) {
      console.error('Error previewing deposit:', err);
      throw err;
    }
  };

  const previewRedeem = async (shares: string): Promise<string> => {
    if (!contracts.vault) {
      throw new Error('Vault contract not available');
    }

    try {
      const sharesWei = ethers.parseEther(shares);
      const assets = await contracts.vault.previewRedeem(sharesWei);
      return ethers.formatEther(assets);
    } catch (err: any) {
      console.error('Error previewing redeem:', err);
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
    deposit,
    redeem,
    previewDeposit,
    previewRedeem,
  };
};