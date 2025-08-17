import '@testing-library/jest-dom';
import { vi } from 'vitest';
import React from 'react';

// Mock Web3 context for testing
const mockWeb3Context = {
  isConnected: false,
  account: null,
  provider: null,
  signer: null,
  contracts: {
    accountToken: null,
    vault: null,
    feeController: null,
    stakingRewards: null,
  },
  connect: vi.fn(),
  disconnect: vi.fn(),
  switchNetwork: vi.fn(),
};

// Mock the Web3Context
vi.mock('../contexts/Web3Context', () => ({
  useWeb3: () => mockWeb3Context,
  Web3Provider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock ethers
vi.mock('ethers', () => ({
  ethers: {
    formatEther: vi.fn(() => '1.0'),
    parseEther: vi.fn(() => ({ toString: () => '1000000000000000000' })),
    formatUnits: vi.fn(() => '1.0'),
    parseUnits: vi.fn(() => ({ toString: () => '1000000000000000000' })),
    Contract: vi.fn(),
    BrowserProvider: vi.fn(),
    id: vi.fn((value: any) => `0x${value}`),
    zeroPadValue: vi.fn((value: any, length: any) => value.padStart(length * 2, '0')),
  },
  formatEther: vi.fn(() => '1.0'),
  parseEther: vi.fn(() => ({ toString: () => '1000000000000000000' })),
}));

// Mock Lucide React icons
vi.mock('lucide-react', () => {
  const MockIcon = (props: any) => React.createElement('div', { ...props, 'data-testid': 'mock-icon' });
  
  return {
    Wallet: MockIcon,
    TrendingUp: MockIcon,
    DollarSign: MockIcon,
    Activity: MockIcon,
    ArrowUpRight: MockIcon,
    ArrowDownRight: MockIcon,
    Coins: MockIcon,
    Gift: MockIcon,
    RefreshCw: MockIcon,
    Filter: MockIcon,
    ExternalLink: MockIcon,
    Clock: MockIcon,
    CheckCircle: MockIcon,
    XCircle: MockIcon,
    Settings: MockIcon,
    Shield: MockIcon,
    AlertTriangle: MockIcon,
    Save: MockIcon,
  };
});

// Global test utilities
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});