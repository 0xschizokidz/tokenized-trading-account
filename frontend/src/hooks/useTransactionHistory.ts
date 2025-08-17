import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import type { TransactionData, ContractCallResult } from '../types/contracts';

export interface TransactionFilter {
  type?: 'all' | 'deposit' | 'redeem' | 'stake' | 'unstake' | 'transfer' | 'claim';
  dateFrom?: Date;
  dateTo?: Date;
  status?: 'all' | 'pending' | 'confirmed' | 'failed';
}

export interface UseTransactionHistoryReturn {
  transactions: ContractCallResult<TransactionData[]>;
  filter: TransactionFilter;
  setFilter: (filter: TransactionFilter) => void;
  refreshTransactions: () => Promise<void>;
  isLoading: boolean;
}

export const useTransactionHistory = (): UseTransactionHistoryReturn => {
  const { provider, account, contracts } = useWeb3();
  const [transactions, setTransactions] = useState<ContractCallResult<TransactionData[]>>({
    data: null,
    error: null,
    loading: true,
    refetch: async () => {}
  });
  const [filter, setFilter] = useState<TransactionFilter>({ type: 'all', status: 'all' });
  const [isLoading, setIsLoading] = useState(false);

  const parseTransactionLogs = useCallback(async (logs: ethers.Log[]): Promise<TransactionData[]> => {
    const parsedTransactions: TransactionData[] = [];

    for (const log of logs) {
      try {
        let parsedLog: ethers.LogDescription | null = null;
        let type: TransactionData['type'] = 'transfer';

        // Try to parse with different contract interfaces
        if (contracts.accountToken) {
          try {
            parsedLog = contracts.accountToken.interface.parseLog({
              topics: log.topics,
              data: log.data
            });
            // AccountToken contract
          } catch {}
        }

        if (!parsedLog && contracts.vault) {
          try {
            parsedLog = contracts.vault.interface.parseLog({
              topics: log.topics,
              data: log.data
            });
            // Vault contract
          } catch {}
        }

        if (!parsedLog && contracts.stakingRewards) {
          try {
            parsedLog = contracts.stakingRewards.interface.parseLog({
              topics: log.topics,
              data: log.data
            });
            // Staking contract
          } catch {}
        }

        if (parsedLog) {
          // Determine transaction type based on event name
          switch (parsedLog.name) {
            case 'Transfer':
              type = 'transfer';
              break;
            case 'Approval':
              type = 'transfer'; // Map approval to transfer type
              break;
            case 'Deposit':
              type = 'deposit';
              break;
            case 'Withdraw':
            case 'Redeem':
              type = 'redeem';
              break;
            case 'Staked':
              type = 'stake';
              break;
            case 'Withdrawn':
              type = 'unstake';
              break;
          }

          // Get transaction receipt for status
          const receipt = await provider?.getTransactionReceipt(log.transactionHash);
          const transaction = await provider?.getTransaction(log.transactionHash);

          if (receipt && transaction) {
            const transactionData: TransactionData = {
              hash: log.transactionHash,
              type,
              amount: parsedLog.args.value || parsedLog.args.amount || parsedLog.args.assets || '0',
              timestamp: new Date().getTime(), // We'll need to get block timestamp
              status: receipt.status === 1 ? 'confirmed' : 'failed',
              gasUsed: receipt.gasUsed.toString(),
              gasPrice: transaction.gasPrice?.toString() || '0'
            };

            parsedTransactions.push(transactionData);
          }
        }
      } catch (error) {
        console.error('Error parsing transaction log:', error);
      }
    }

    return parsedTransactions;
  }, [provider, contracts]);

  const fetchTransactions = useCallback(async () => {
    if (!provider || !account || !contracts.accountToken) {
      setTransactions({ data: [], error: null, loading: false, refetch: async () => {} });
      return;
    }

    setTransactions(prev => ({ ...prev, loading: true, error: null }));
    setIsLoading(true);

    try {
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 10000); // Last ~10k blocks

      // Get logs from all relevant contracts
      const allLogs: ethers.Log[] = [];

      // AccountToken logs
      if (contracts.accountToken) {
        const tokenLogs = await provider.getLogs({
          address: await contracts.accountToken.getAddress(),
          fromBlock,
          toBlock: 'latest',
          topics: [
            [
              ethers.id('Transfer(address,address,uint256)'),
              ethers.id('Approval(address,address,uint256)')
            ],
            [ethers.zeroPadValue(account, 32)],
            [ethers.zeroPadValue(account, 32)]
          ]
        });
        allLogs.push(...tokenLogs);
      }

      // Vault logs
      if (contracts.vault) {
        const vaultLogs = await provider.getLogs({
          address: await contracts.vault.getAddress(),
          fromBlock,
          toBlock: 'latest',
          topics: [
            [
              ethers.id('Deposit(address,address,uint256,uint256)'),
              ethers.id('Withdraw(address,address,address,uint256,uint256)')
            ],
            [ethers.zeroPadValue(account, 32)]
          ]
        });
        allLogs.push(...vaultLogs);
      }

      // Staking logs
      if (contracts.stakingRewards) {
        const stakingLogs = await provider.getLogs({
          address: await contracts.stakingRewards.getAddress(),
          fromBlock,
          toBlock: 'latest',
          topics: [
            [
              ethers.id('Staked(address,uint256)'),
              ethers.id('Withdrawn(address,uint256)'),
              ethers.id('RewardPaid(address,uint256)')
            ],
            [ethers.zeroPadValue(account, 32)]
          ]
        });
        allLogs.push(...stakingLogs);
      }

      // Sort logs by block number and transaction index
      allLogs.sort((a, b) => {
        if (a.blockNumber !== b.blockNumber) {
          return b.blockNumber - a.blockNumber; // Most recent first
        }
        return (b.transactionIndex || 0) - (a.transactionIndex || 0);
      });

      const parsedTransactions = await parseTransactionLogs(allLogs);
      
      // Apply filters
      let filteredTransactions = parsedTransactions;
      
      if (filter.type && filter.type !== 'all') {
        filteredTransactions = filteredTransactions.filter(tx => tx.type === filter.type);
      }
      
      if (filter.status && filter.status !== 'all') {
        filteredTransactions = filteredTransactions.filter(tx => tx.status === filter.status);
      }
      
      if (filter.dateFrom) {
        filteredTransactions = filteredTransactions.filter(tx => tx.timestamp >= filter.dateFrom!.getTime());
      }
      
      if (filter.dateTo) {
        filteredTransactions = filteredTransactions.filter(tx => tx.timestamp <= filter.dateTo!.getTime());
      }

      setTransactions({ data: filteredTransactions, error: null, loading: false, refetch: async () => {} });
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setTransactions({
        data: null,
        error: { 
          code: 'FETCH_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch transactions' 
        },
        loading: false,
        refetch: async () => {}
      });
    } finally {
      setIsLoading(false);
    }
  }, [provider, account, contracts, filter, parseTransactionLogs]);

  const refreshTransactions = useCallback(async () => {
    await fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Set up real-time updates (simplified version)
  useEffect(() => {
    if (!provider || !account) return;

    const handleNewBlock = () => {
      // Debounce to avoid too frequent updates
      setTimeout(() => {
        fetchTransactions();
      }, 2000);
    };

    provider.on('block', handleNewBlock);

    return () => {
      provider.off('block', handleNewBlock);
    };
  }, [provider, account, fetchTransactions]);

  return {
    transactions,
    filter,
    setFilter,
    refreshTransactions,
    isLoading
  };
};