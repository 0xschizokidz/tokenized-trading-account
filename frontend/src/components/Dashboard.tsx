import React from 'react';
import { useWeb3 } from '../contexts/Web3Context';
import { useAccountToken, useVault, useStaking } from '../hooks';
import { TrendingUp, Wallet, DollarSign, Activity, RefreshCw, ArrowUpDown } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { isConnected } = useWeb3();
  const accountToken = useAccountToken();
  const vault = useVault();
  const staking = useStaking();

  // Calculate total portfolio value
  const totalPortfolioValue = React.useMemo(() => {
    if (!accountToken.data.data || !vault.data.data || !staking.data.data) {
      return '0';
    }
    
    const balance = parseFloat(accountToken.data.data.balance);
    const vaultAssets = parseFloat(vault.data.data.userAssets);
    const stakedAmount = parseFloat(staking.data.data.stakedBalance);
    
    return (balance + vaultAssets + stakedAmount).toFixed(4);
  }, [accountToken.data.data, vault.data.data, staking.data.data]);

  const loading = accountToken.data.loading || vault.data.loading || staking.data.loading;
  const error = accountToken.data.error || vault.data.error || staking.data.error;

  const refreshData = async () => {
    await Promise.all([
      accountToken.data.refetch(),
      vault.data.refetch(),
      staking.data.refetch(),
    ]);
  };

  const formatNumber = (value: string, decimals: number = 4) => {
    const num = parseFloat(value);
    if (num === 0) return '0';
    if (num < 0.0001) return '< 0.0001';
    return num.toFixed(decimals);
  };

  const StatCard: React.FC<{
    title: string;
    value: string;
    icon: React.ReactNode;
    subtitle?: string;
    trend?: 'up' | 'down' | 'neutral';
  }> = ({ title, value, icon, subtitle, trend }) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{formatNumber(value)}</p>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
        <div className="p-3 bg-blue-50 rounded-full">
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center">
          <TrendingUp 
            className={`w-4 h-4 mr-1 ${
              trend === 'up' ? 'text-green-500' : 
              trend === 'down' ? 'text-red-500 rotate-180' : 'text-gray-400'
            }`} 
          />
          <span className="text-sm text-gray-600">Portfolio growth</span>
        </div>
      )}
    </div>
  );

  if (!isConnected) {
    return (
      <div className="text-center py-12">
        <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Connect Your Wallet</h2>
        <p className="text-gray-600">Please connect your wallet to view your dashboard</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Overview of your tokenized trading account</p>
        </div>
        <button
          onClick={refreshData}
          disabled={loading}
          className="inline-flex items-center justify-center p-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-red-800">{error.message}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Portfolio Value"
          value={totalPortfolioValue}
          icon={<DollarSign className="w-6 h-6 text-blue-600" />}
          subtitle="ACT tokens"
          trend="up"
        />
        
        <StatCard
          title="Account Token Balance"
          value={accountToken.data.data?.balance || '0'}
          icon={<Wallet className="w-6 h-6 text-blue-600" />}
          subtitle="Available ACT"
        />
        
        <StatCard
          title="Vault Position"
          value={vault.data.data?.userAssets || '0'}
          icon={<Activity className="w-6 h-6 text-blue-600" />}
          subtitle={`${formatNumber(vault.data.data?.userShares || '0')} shares`}
        />
        
        <StatCard
          title="Staked Amount"
          value={staking.data.data?.stakedBalance || '0'}
          icon={<TrendingUp className="w-6 h-6 text-blue-600" />}
          subtitle={`${formatNumber(staking.data.data?.earnedRewards || '0')} rewards`}
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="inline-flex items-start justify-start p-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-left w-full">
            <div className="flex items-center">
              <ArrowUpDown className="w-5 h-5 mr-3" />
              <div>
                <p className="font-medium">Deposit/Redeem</p>
                <p className="text-sm opacity-75">Manage vault positions</p>
              </div>
            </div>
          </button>
          
          <button className="inline-flex items-start justify-start p-4 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors text-left w-full">
            <div className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-3" />
              <div>
                <p className="font-medium">Stake Tokens</p>
                <p className="text-sm opacity-75">Earn staking rewards</p>
              </div>
            </div>
          </button>
          
          <button className="inline-flex items-start justify-start p-4 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors text-left w-full">
            <div className="flex items-center">
              <Activity className="w-5 h-5 mr-3" />
              <div>
                <p className="font-medium">View History</p>
                <p className="text-sm opacity-75">Track transactions</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
        <div className="text-center py-8 text-gray-500">
          <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No recent activity</p>
          <p className="text-sm">Your transactions will appear here</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;