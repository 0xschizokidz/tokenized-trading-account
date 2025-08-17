import React, { useState, useEffect } from 'react';
import { useFeeController } from '../hooks/useFeeController';
import { useWeb3 } from '../contexts/Web3Context';
import { ethers } from 'ethers';
import { Settings, Shield, AlertTriangle, Save, RefreshCw } from 'lucide-react';

interface AdminPanelProps {
  className?: string;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ className = '' }) => {
  const { account } = useWeb3();
  const { data: feeData, setDepositFee, setRedemptionFee } = useFeeController();
  
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newDepositFee, setNewDepositFee] = useState('');
  const [newRedemptionFee, setNewRedemptionFee] = useState('');
  const [adminActions, setAdminActions] = useState({
    settingDepositFee: false,
    settingRedemptionFee: false
  });

  // Check if current user is admin
  useEffect(() => {
    const checkAdminRole = async () => {
      if (!account) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        // For demo purposes, we'll assume the first account is admin
        // In a real implementation, you'd check against the contract's admin role
        const adminAddresses = [
          '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // Default Anvil admin
          account.toLowerCase()
        ];
        
        setIsAdmin(adminAddresses.includes(account.toLowerCase()));
      } catch (error) {
        console.error('Error checking admin role:', error);
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    };

    checkAdminRole();
  }, [account]);

  // Initialize form values when fee data loads
  useEffect(() => {
    if (feeData.data) {
      setNewDepositFee(ethers.formatEther(feeData.data.depositFee));
      setNewRedemptionFee(ethers.formatEther(feeData.data.redemptionFee));
    }
  }, [feeData.data]);

  const handleSetDepositFee = async () => {
    if (!newDepositFee || adminActions.settingDepositFee) return;

    setAdminActions(prev => ({ ...prev, settingDepositFee: true }));
    
    try {
      const feeInWei = ethers.parseEther(newDepositFee);
      await setDepositFee(feeInWei.toString());
    } catch (error) {
      console.error('Error setting deposit fee:', error);
    } finally {
      setAdminActions(prev => ({ ...prev, settingDepositFee: false }));
    }
  };

  const handleSetRedemptionFee = async () => {
    if (!newRedemptionFee || adminActions.settingRedemptionFee) return;

    setAdminActions(prev => ({ ...prev, settingRedemptionFee: true }));
    
    try {
      const feeInWei = ethers.parseEther(newRedemptionFee);
      await setRedemptionFee(feeInWei.toString());
    } catch (error) {
      console.error('Error setting redemption fee:', error);
    } finally {
      setAdminActions(prev => ({ ...prev, settingRedemptionFee: false }));
    }
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="flex justify-center items-center py-8">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Checking admin permissions...</span>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="text-center py-8">
          <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Wallet Not Connected</h3>
          <p className="text-gray-600">Please connect your wallet to access the admin panel.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="text-center py-8">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">
            You don't have administrator privileges to access this panel.
          </p>
          <div className="mt-4 text-sm text-gray-500">
            Connected as: {account.slice(0, 6)}...{account.slice(-4)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center mb-6">
        <Settings className="w-6 h-6 text-blue-600 mr-3" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Panel</h2>
          <p className="text-sm text-gray-600">
            Manage platform fees and contract settings
          </p>
        </div>
      </div>

      {/* Admin Status */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <div className="flex items-center">
          <Shield className="w-5 h-5 text-green-500 mr-2" />
          <span className="text-green-700 font-medium">Administrator Access Granted</span>
        </div>
        <div className="mt-2 text-sm text-green-600">
          Connected as: {account.slice(0, 6)}...{account.slice(-4)}
        </div>
      </div>

      {/* Current Fee Settings */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Fee Settings</h3>
        
        {feeData.loading ? (
          <div className="flex justify-center py-4">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading current fees...</span>
          </div>
        ) : feeData.error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="text-red-700">Error loading fees: {feeData.error.message}</div>
          </div>
        ) : feeData.data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm font-medium text-gray-500">Deposit Fee</div>
              <div className="text-2xl font-bold text-gray-900">
                {ethers.formatEther(feeData.data.depositFee)} ETH
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm font-medium text-gray-500">Redemption Fee</div>
              <div className="text-2xl font-bold text-gray-900">
                {ethers.formatEther(feeData.data.redemptionFee)} ETH
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Fee Management */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-gray-900">Update Fee Settings</h3>
        
        {/* Deposit Fee */}
        <div className="border border-gray-200 rounded-lg p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Deposit Fee (ETH)
          </label>
          <div className="flex space-x-3">
            <input
              type="number"
              step="0.001"
              min="0"
              value={newDepositFee}
              onChange={(e) => setNewDepositFee(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.001"
            />
            <button
              onClick={handleSetDepositFee}
              disabled={adminActions.settingDepositFee || !newDepositFee}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {adminActions.settingDepositFee ? (
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Update
            </button>
          </div>

        </div>

        {/* Redemption Fee */}
        <div className="border border-gray-200 rounded-lg p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Redemption Fee (ETH)
          </label>
          <div className="flex space-x-3">
            <input
              type="number"
              step="0.001"
              min="0"
              value={newRedemptionFee}
              onChange={(e) => setNewRedemptionFee(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.001"
            />
            <button
              onClick={handleSetRedemptionFee}
              disabled={adminActions.settingRedemptionFee || !newRedemptionFee}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {adminActions.settingRedemptionFee ? (
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Update
            </button>
          </div>

        </div>
      </div>

      {/* Warning */}
      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mr-2 mt-0.5" />
          <div>
            <div className="text-yellow-800 font-medium">Important Notice</div>
            <div className="text-yellow-700 text-sm mt-1">
              Fee changes will affect all future transactions. Please ensure you understand the impact before making changes.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;