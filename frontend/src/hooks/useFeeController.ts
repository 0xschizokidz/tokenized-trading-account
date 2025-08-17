import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import type { FeeData, ContractCallResult, TransactionResult, TransactionOptions } from '../types/contracts';

export const useFeeController = (): {
  data: ContractCallResult<FeeData>;
  setDepositFee: (fee: string, options?: TransactionOptions) => Promise<TransactionResult>;
  setRedemptionFee: (fee: string, options?: TransactionOptions) => Promise<TransactionResult>;
  checkAdminRole: (address: string) => Promise<boolean>;
} => {
  const { contracts, isConnected } = useWeb3();
  const [data, setData] = useState<FeeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!isConnected || !contracts.feeController) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [depositFee, redemptionFee] = await Promise.all([
        contracts.feeController.getDepositFee(),
        contracts.feeController.getRedemptionFee(),
      ]);

      setData({
        depositFee: ethers.formatUnits(depositFee, 4), // Fee is in basis points (10000 = 100%)
        redemptionFee: ethers.formatUnits(redemptionFee, 4),
      });
    } catch (err: any) {
      console.error('Error fetching fee data:', err);
      setError({
        code: err.code || 'UNKNOWN_ERROR',
        message: err.message || 'Failed to fetch fee data',
        reason: err.reason,
      });
    } finally {
      setLoading(false);
    }
  }, [isConnected, contracts.feeController]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const setDepositFee = async (fee: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.feeController) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Fee controller contract not available' },
        success: false,
      };
    }

    try {
      // Convert percentage to basis points (e.g., 1% = 100 basis points)
      const feeBasisPoints = Math.round(parseFloat(fee) * 100);
      const tx = await contracts.feeController.setDepositFee(feeBasisPoints, options || {});
      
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
          message: err.message || 'Setting deposit fee failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const setRedemptionFee = async (fee: string, options?: TransactionOptions): Promise<TransactionResult> => {
    if (!contracts.feeController) {
      return {
        hash: null,
        loading: false,
        error: { code: 'NO_CONTRACT', message: 'Fee controller contract not available' },
        success: false,
      };
    }

    try {
      // Convert percentage to basis points (e.g., 1% = 100 basis points)
      const feeBasisPoints = Math.round(parseFloat(fee) * 100);
      const tx = await contracts.feeController.setRedemptionFee(feeBasisPoints, options || {});
      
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
          message: err.message || 'Setting redemption fee failed',
          reason: err.reason,
        },
        success: false,
      };
    }
  };

  const checkAdminRole = async (address: string): Promise<boolean> => {
    if (!contracts.feeController) {
      throw new Error('Fee controller contract not available');
    }

    try {
      const adminRole = await contracts.feeController.ADMIN_ROLE();
      const hasRole = await contracts.feeController.hasRole(adminRole, address);
      return hasRole;
    } catch (err: any) {
      console.error('Error checking admin role:', err);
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
    setDepositFee,
    setRedemptionFee,
    checkAdminRole,
  };
};