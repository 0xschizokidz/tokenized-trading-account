import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DepositRedeem from '../components/DepositRedeem';
import { Web3Provider } from '../contexts/Web3Context';

// Mock the hooks
vi.mock('../hooks', () => ({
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
    deposit: vi.fn().mockResolvedValue({ hash: '0x123' }),
    redeem: vi.fn().mockResolvedValue({ hash: '0x456' }),
    previewDeposit: vi.fn().mockResolvedValue('950000000000000000'),
    previewRedeem: vi.fn().mockResolvedValue('950000000000000000'),
  }),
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
  useFeeController: () => ({
    data: {
      data: {
        depositFee: '100',
        redemptionFee: '100',
      },
      loading: false,
      error: null,
    },
    setDepositFee: vi.fn(),
    setRedemptionFee: vi.fn(),
    checkAdminRole: vi.fn(),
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

describe('DepositRedeem Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing in deposit mode', () => {
    renderWithProviders(<DepositRedeem mode="deposit" />);
    expect(document.body).toBeInTheDocument();
  });

  it('renders without crashing in redeem mode', () => {
    renderWithProviders(<DepositRedeem mode="redeem" />);
    expect(document.body).toBeInTheDocument();
  });

  it('displays deposit form title', () => {
    renderWithProviders(<DepositRedeem mode="deposit" />);
    expect(screen.getByText('Deposit Assets')).toBeInTheDocument();
  });

  it('displays redeem form title', () => {
    renderWithProviders(<DepositRedeem mode="redeem" />);
    expect(screen.getByText('Redeem Shares')).toBeInTheDocument();
  });

  it('shows amount input field', () => {
    renderWithProviders(<DepositRedeem mode="deposit" />);
    expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
  });
});