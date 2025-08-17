import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES, RPC_URL, CHAIN_ID } from '../contracts/addresses';
import { AccountTokenABI, VaultABI, FeeControllerABI, StakingRewardsABI } from '../contracts/abis';

interface Web3ContextType {
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  account: string | null;
  chainId: number | null;
  isConnected: boolean;
  isConnecting: boolean;
  contracts: {
    accountToken: ethers.Contract | null;
    vault: ethers.Contract | null;
    feeController: ethers.Contract | null;
    stakingRewards: ethers.Contract | null;
  };
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToAnvil: () => Promise<void>;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (context === undefined) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

interface Web3ProviderProps {
  children: ReactNode;
}

export const Web3Provider: React.FC<Web3ProviderProps> = ({ children }) => {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [contracts, setContracts] = useState<{
    accountToken: ethers.Contract | null;
    vault: ethers.Contract | null;
    feeController: ethers.Contract | null;
    stakingRewards: ethers.Contract | null;
  }>({
    accountToken: null,
    vault: null,
    feeController: null,
    stakingRewards: null,
  });

  const initializeContracts = (signer: ethers.JsonRpcSigner) => {
    const accountToken = new ethers.Contract(CONTRACT_ADDRESSES.AccountToken, AccountTokenABI, signer);
    const vault = new ethers.Contract(CONTRACT_ADDRESSES.Vault, VaultABI, signer);
    const feeController = new ethers.Contract(CONTRACT_ADDRESSES.FeeController, FeeControllerABI, signer);
    const stakingRewards = new ethers.Contract(CONTRACT_ADDRESSES.StakingRewards, StakingRewardsABI, signer);

    setContracts({
      accountToken,
      vault,
      feeController,
      stakingRewards,
    });
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('Please install MetaMask!');
      return;
    }

    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const network = await provider.getNetwork();

      setProvider(provider);
      setSigner(signer);
      setAccount(address);
      setChainId(Number(network.chainId));
      setIsConnected(true);

      initializeContracts(signer);

      // Check if we're on the correct network
      if (Number(network.chainId) !== CHAIN_ID) {
        await switchToAnvil();
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setProvider(null);
    setSigner(null);
    setAccount(null);
    setChainId(null);
    setIsConnected(false);
    setContracts({
      accountToken: null,
      vault: null,
      feeController: null,
      stakingRewards: null,
    });
  };

  const switchToAnvil = async () => {
    if (!window.ethereum) return;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
      });
    } catch (switchError: any) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${CHAIN_ID.toString(16)}`,
                chainName: 'Anvil Local',
                nativeCurrency: {
                  name: 'Ethereum',
                  symbol: 'ETH',
                  decimals: 18,
                },
                rpcUrls: [RPC_URL],
              },
            ],
          });
        } catch (addError) {
          console.error('Failed to add Anvil network:', addError);
        }
      } else {
        console.error('Failed to switch to Anvil network:', switchError);
      }
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else if (accounts[0] !== account) {
          setAccount(accounts[0]);
        }
      };

      const handleChainChanged = (chainId: string) => {
        setChainId(parseInt(chainId, 16));
        window.location.reload(); // Reload to reset state
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [account]);

  // Auto-connect if previously connected
  useEffect(() => {
    const autoConnect = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            await connectWallet();
          }
        } catch (error) {
          console.error('Auto-connect failed:', error);
        }
      }
    };

    autoConnect();
  }, []);

  const value: Web3ContextType = {
    provider,
    signer,
    account,
    chainId,
    isConnected,
    isConnecting,
    contracts,
    connectWallet,
    disconnectWallet,
    switchToAnvil,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
};

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: any;
  }
}