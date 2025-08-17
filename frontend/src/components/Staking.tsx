import React, { useState } from 'react';
import { useStaking, useAccountToken } from '../hooks';
import { TrendingUp, Gift, ArrowUp, ArrowDown, AlertCircle } from 'lucide-react';

const Staking: React.FC = () => {
  const [stakeAmount, setStakeAmount] = useState('');
  const [unstakeAmount, setUnstakeAmount] = useState('');
  const [isStaking, setIsStaking] = useState(false);
  const [isUnstaking, setIsUnstaking] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  
  const staking = useStaking();
  const accountToken = useAccountToken();

  const handleStake = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stakeAmount || parseFloat(stakeAmount) <= 0) {
      return;
    }
    
    setIsStaking(true);
    
    try {
      await staking.stake(stakeAmount);
      setStakeAmount('');
      
      // Refresh data
      await Promise.all([
        staking.data.refetch(),
        accountToken.data.refetch(),
      ]);
    } catch (error) {
      console.error('Staking failed:', error);
    } finally {
      setIsStaking(false);
    }
  };

  const handleUnstake = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!unstakeAmount || parseFloat(unstakeAmount) <= 0) {
      return;
    }
    
    setIsUnstaking(true);
    
    try {
      await staking.unstake(unstakeAmount);
      setUnstakeAmount('');
      
      // Refresh data
      await Promise.all([
        staking.data.refetch(),
        accountToken.data.refetch(),
      ]);
    } catch (error) {
      console.error('Unstaking failed:', error);
    } finally {
      setIsUnstaking(false);
    }
  };

  const handleClaimRewards = async () => {
    setIsClaiming(true);
    
    try {
      await staking.claimRewards();
      
      // Refresh data
      await Promise.all([
        staking.data.refetch(),
        accountToken.data.refetch(),
      ]);
    } catch (error) {
      console.error('Claiming rewards failed:', error);
    } finally {
      setIsClaiming(false);
    }
  };

  const handleExit = async () => {
    setIsExiting(true);
    
    try {
      await staking.exit();
      
      // Refresh data
      await Promise.all([
        staking.data.refetch(),
        accountToken.data.refetch(),
      ]);
    } catch (error) {
      console.error('Exit failed:', error);
    } finally {
      setIsExiting(false);
    }
  };

  const availableBalance = accountToken.data.data?.balance || '0';
  const stakedBalance = staking.data.data?.stakedBalance || '0';
  const earnedRewards = staking.data.data?.earnedRewards || '0';
  const totalStaked = staking.data.data?.totalStaked || '0';
  const rewardRate = staking.data.data?.rewardRate || '0';

  const isStakeValid = stakeAmount && parseFloat(stakeAmount) > 0 && parseFloat(stakeAmount) <= parseFloat(availableBalance);
  const isUnstakeValid = unstakeAmount && parseFloat(unstakeAmount) > 0 && parseFloat(unstakeAmount) <= parseFloat(stakedBalance);
  const hasRewards = parseFloat(earnedRewards) > 0;
  const hasStakedTokens = parseFloat(stakedBalance) > 0;

  const loading = staking.data.loading || accountToken.data.loading;
  const error = staking.data.error || accountToken.data.error;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center">
          <TrendingUp className="w-6 h-6 mr-2 text-blue-600" />
          Staking Rewards
        </h1>
        <p className="text-gray-600">
          Stake your ACT tokens to earn rewards. The longer you stake, the more you earn.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-center">
            <AlertCircle className="w-4 h-4 text-red-600 mr-2" />
            <p className="text-red-800 text-sm">{error.message}</p>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Your Staked</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? 'Loading...' : `${parseFloat(stakedBalance).toFixed(4)}`}
              </p>
              <p className="text-xs text-gray-500">ACT tokens</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Earned Rewards</p>
              <p className="text-2xl font-bold text-green-600">
                {loading ? 'Loading...' : `${parseFloat(earnedRewards).toFixed(4)}`}
              </p>
              <p className="text-xs text-gray-500">ACT tokens</p>
            </div>
            <Gift className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Staked</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? 'Loading...' : `${parseFloat(totalStaked).toFixed(4)}`}
              </p>
              <p className="text-xs text-gray-500">ACT tokens</p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Reward Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? 'Loading...' : `${parseFloat(rewardRate).toFixed(6)}`}
              </p>
              <p className="text-xs text-gray-500">ACT per second</p>
            </div>
            <Gift className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Staking Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stake Tokens */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <ArrowUp className="w-5 h-5 mr-2 text-green-600" />
            Stake Tokens
          </h2>
          
          <form onSubmit={handleStake} className="space-y-4">
            <div>
              <label htmlFor="stakeAmount" className="block text-sm font-medium text-gray-700 mb-2">
                Amount to Stake (ACT)
              </label>
              <div className="relative">
                <input
                  type="number"
                  id="stakeAmount"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  placeholder="0.0"
                  step="0.0001"
                  min="0"
                  max={availableBalance}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-16"
                  disabled={isStaking || loading}
                />
                <button
                  type="button"
                  onClick={() => setStakeAmount(availableBalance)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-800 text-sm font-medium"
                  disabled={isStaking || loading}
                >
                  MAX
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Available: {parseFloat(availableBalance).toFixed(4)} ACT
              </p>
            </div>
            
            <button
              type="submit"
              disabled={!isStakeValid || isStaking || loading}
              className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
                isStakeValid && !isStaking && !loading
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isStaking ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Staking...
                </div>
              ) : (
                'Stake Tokens'
              )}
            </button>
          </form>
        </div>

        {/* Unstake Tokens */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <ArrowDown className="w-5 h-5 mr-2 text-red-600" />
            Unstake Tokens
          </h2>
          
          <form onSubmit={handleUnstake} className="space-y-4">
            <div>
              <label htmlFor="unstakeAmount" className="block text-sm font-medium text-gray-700 mb-2">
                Amount to Unstake (ACT)
              </label>
              <div className="relative">
                <input
                  type="number"
                  id="unstakeAmount"
                  value={unstakeAmount}
                  onChange={(e) => setUnstakeAmount(e.target.value)}
                  placeholder="0.0"
                  step="0.0001"
                  min="0"
                  max={stakedBalance}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-16"
                  disabled={isUnstaking || loading}
                />
                <button
                  type="button"
                  onClick={() => setUnstakeAmount(stakedBalance)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-800 text-sm font-medium"
                  disabled={isUnstaking || loading}
                >
                  MAX
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Staked: {parseFloat(stakedBalance).toFixed(4)} ACT
              </p>
            </div>
            
            <button
              type="submit"
              disabled={!isUnstakeValid || isUnstaking || loading}
              className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
                isUnstakeValid && !isUnstaking && !loading
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isUnstaking ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Unstaking...
                </div>
              ) : (
                'Unstake Tokens'
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Reward Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Gift className="w-5 h-5 mr-2 text-green-600" />
          Reward Actions
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={handleClaimRewards}
            disabled={!hasRewards || isClaiming || loading}
            className={`py-3 px-4 rounded-md font-medium transition-colors ${
              hasRewards && !isClaiming && !loading
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isClaiming ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Claiming...
              </div>
            ) : (
              `Claim Rewards (${parseFloat(earnedRewards).toFixed(4)} ACT)`
            )}
          </button>
          
          <button
            onClick={handleExit}
            disabled={!hasStakedTokens || isExiting || loading}
            className={`py-3 px-4 rounded-md font-medium transition-colors ${
              hasStakedTokens && !isExiting && !loading
                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isExiting ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Exiting...
              </div>
            ) : (
              'Exit (Unstake All + Claim)'
            )}
          </button>
        </div>
        
        <p className="text-sm text-gray-600 mt-4">
          <strong>Claim Rewards:</strong> Collect your earned rewards without unstaking your tokens.<br />
          <strong>Exit:</strong> Unstake all your tokens and claim all rewards in one transaction.
        </p>
      </div>
    </div>
  );
};

export default Staking;