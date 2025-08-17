import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Dashboard from '../components/Dashboard';
import { Web3Provider } from '../contexts/Web3Context';

// Mock the hooks
vi.mock('../hooks', () => ({
  useAccountToken: () => ({
    data: {
      data: {
        balance: '1000000000000000000',
        totalSupply: '10000000000000000000',
        name: 'Test Token',
        symbol: 'TEST',
      },
      loading: false,
      error: null,
    },
    mint: vi.fn(),
    burn: vi.fn(),
    transfer: vi.fn(),
  }),
  useVault: () => ({
    data: {
      data: {
        totalAssets: '5000000000000000000',
        totalShares: '5000000000000000000',
        depositFee: '100',
        redemptionFee: '100',
      },
      loading: false,
      error: null,
    },
    deposit: vi.fn(),
    redeem: vi.fn(),
    previewDeposit: vi.fn(),
    previewRedeem: vi.fn(),
  }),
  useStaking: () => ({
    data: {
      data: {
        totalStaked: '2000000000000000000',
        rewardRate: '100000000000000000',
        userStaked: '500000000000000000',
        userRewards: '50000000000000000',
      },
      loading: false,
      error: null,
    },
    stake: vi.fn(),
    unstake: vi.fn(),
    claimRewards: vi.fn(),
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

describe('Dashboard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    renderWithProviders(<Dashboard />);
    expect(document.body).toBeInTheDocument();
  });

  it('displays portfolio overview', () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText('Portfolio Overview')).toBeInTheDocument();
  });

  it('shows account balance section', () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText('Account Balance')).toBeInTheDocument();
  });

  it('displays vault assets section', () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText('Vault Assets')).toBeInTheDocument();
  });

  it('shows staking information', () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText('Total Staked')).toBeInTheDocument();
  });
});