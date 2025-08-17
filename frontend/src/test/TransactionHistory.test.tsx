import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import TransactionHistory from '../components/TransactionHistory';
import { Web3Provider } from '../contexts/Web3Context';
import type { TransactionData } from '../types/contracts';

// Mock transaction data
const mockTransactions: TransactionData[] = [
  {
    hash: '0x123456789abcdef',
    type: 'deposit',
    amount: '1000000000000000000',
    timestamp: Date.now() - 3600000,
    status: 'confirmed',
    gasUsed: '21000',
    gasPrice: '20000000000',
  },
  {
    hash: '0xabcdef123456789',
    type: 'redeem',
    amount: '500000000000000000',
    timestamp: Date.now() - 7200000,
    status: 'confirmed',
    gasUsed: '25000',
    gasPrice: '22000000000',
  },
];

// Mock the useTransactionHistory hook
vi.mock('../hooks', () => ({
  useTransactionHistory: () => ({
    transactions: mockTransactions,
    loading: false,
    error: null,
    refetch: vi.fn(),
    totalTransactions: mockTransactions.length,
    hasMore: false,
    loadMore: vi.fn(),
  }),
}));

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <Web3Provider>
        {component}
      </Web3Provider>
    </BrowserRouter>
  );
};

describe('TransactionHistory Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    renderWithProviders(<TransactionHistory />);
    expect(document.body).toBeInTheDocument();
  });

  it('displays transaction history title', () => {
    renderWithProviders(<TransactionHistory />);
    expect(screen.getByText('Transaction History')).toBeInTheDocument();
  });

  it('shows transaction data when available', () => {
    renderWithProviders(<TransactionHistory />);
    // Check if any transaction hash is displayed
    const hasTransactionData = screen.queryByText(/0x[a-fA-F0-9]+/) !== null;
    expect(hasTransactionData).toBe(true);
  });

  it('displays total transactions count', () => {
    renderWithProviders(<TransactionHistory />);
    expect(screen.getByText('Total Transactions')).toBeInTheDocument();
  });

  it('shows refresh functionality', () => {
    renderWithProviders(<TransactionHistory />);
    const refreshElements = screen.queryAllByText(/refresh/i);
    expect(refreshElements.length).toBeGreaterThan(0);
  });
});