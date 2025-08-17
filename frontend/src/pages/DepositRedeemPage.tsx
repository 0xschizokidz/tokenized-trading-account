import React, { useState } from 'react';
import DepositRedeem from '../components/DepositRedeem';
import { ArrowUpDown } from 'lucide-react';

const DepositRedeemPage: React.FC = () => {
  const [mode, setMode] = useState<'deposit' | 'redeem'>('deposit');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
          <ArrowUpDown className="w-6 h-6 mr-2 text-blue-600" />
          Deposit & Redeem
        </h1>
        <p className="text-gray-600 mb-6">
          Deposit ACT tokens to receive vault shares, or redeem your shares to get ACT tokens back.
        </p>
        
        {/* Mode Toggle */}
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
          <button
            onClick={() => setMode('deposit')}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              mode === 'deposit'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Deposit
          </button>
          <button
            onClick={() => setMode('redeem')}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              mode === 'redeem'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Redeem
          </button>
        </div>
      </div>

      {/* Deposit/Redeem Component */}
      <DepositRedeem mode={mode} />
      
      {/* Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">How Deposits Work</h3>
          <ul className="text-blue-800 text-sm space-y-1">
            <li>• Deposit ACT tokens to receive vault shares</li>
            <li>• Shares represent your proportional ownership</li>
            <li>• Earn yield through vault strategies</li>
            <li>• Small deposit fee applies</li>
          </ul>
        </div>
        
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-900 mb-2">How Redemptions Work</h3>
          <ul className="text-green-800 text-sm space-y-1">
            <li>• Redeem shares to get ACT tokens back</li>
            <li>• Receive your share of vault assets</li>
            <li>• Includes any earned yield</li>
            <li>• Small redemption fee applies</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DepositRedeemPage;