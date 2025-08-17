import React, { useState } from 'react';
import { useVault, useFeeController } from '../hooks';
import { ArrowDownUp, DollarSign, Percent, AlertCircle } from 'lucide-react';

interface DepositRedeemProps {
  mode: 'deposit' | 'redeem';
}

const DepositRedeem: React.FC<DepositRedeemProps> = ({ mode }) => {
  const [amount, setAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const vault = useVault();
  const feeController = useFeeController();

  const isDeposit = mode === 'deposit';
  const title = isDeposit ? 'Deposit Assets' : 'Redeem Shares';
  const buttonText = isDeposit ? 'Deposit' : 'Redeem';
  const inputLabel = isDeposit ? 'Amount to Deposit (ACT)' : 'Shares to Redeem';
  
  // Calculate fees and preview amounts
  const feeRate = isDeposit 
    ? feeController.data.data?.depositFee || '0'
    : feeController.data.data?.redemptionFee || '0';
  
  const [previewAmount, setPreviewAmount] = useState('0');
  
  // Update preview amount when amount changes
  React.useEffect(() => {
    const updatePreview = async () => {
      if (!amount || parseFloat(amount) <= 0) {
        setPreviewAmount('0');
        return;
      }
      
      try {
         if (isDeposit) {
           const result = await vault.previewDeposit(amount);
           setPreviewAmount(result || '0');
         } else {
           const result = await vault.previewRedeem(amount);
           setPreviewAmount(result || '0');
         }
       } catch (error) {
         console.error('Preview calculation failed:', error);
         setPreviewAmount('0');
       }
    };
    
    updatePreview();
  }, [amount, isDeposit, vault]);
  
  const feeAmount = React.useMemo(() => {
    if (!amount || !feeRate) return '0';
    
    const inputAmount = parseFloat(amount);
    const fee = parseFloat(feeRate);
    
    if (isNaN(inputAmount) || isNaN(fee)) return '0';
    
    return (inputAmount * fee / 100).toFixed(4);
  }, [amount, feeRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) <= 0) {
      return;
    }
    
    setIsProcessing(true);
    
    try {
      if (isDeposit) {
        await vault.deposit(amount);
      } else {
        await vault.redeem(amount);
      }
      
      // Reset form on success
      setAmount('');
      
      // Refresh data
      await vault.data.refetch();
    } catch (error) {
      console.error(`${mode} failed:`, error);
    } finally {
      setIsProcessing(false);
    }
  };

  const maxAmount = isDeposit 
    ? vault.data.data?.userAssets || '0'
    : vault.data.data?.userShares || '0';

  const handleMaxClick = () => {
    setAmount(maxAmount);
  };

  const isValid = amount && parseFloat(amount) > 0 && parseFloat(amount) <= parseFloat(maxAmount);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <ArrowDownUp className="w-5 h-5 mr-2 text-blue-600" />
          {title}
        </h2>
        
        {vault.data.loading && (
          <div className="text-sm text-gray-500">Loading...</div>
        )}
      </div>

      {vault.data.error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-center">
            <AlertCircle className="w-4 h-4 text-red-600 mr-2" />
            <p className="text-red-800 text-sm">{vault.data.error.message}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
            {inputLabel}
          </label>
          <div className="relative">
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              step="0.0001"
              min="0"
              max={maxAmount}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-16"
              disabled={isProcessing || vault.data.loading}
            />
            <button
              type="button"
              onClick={handleMaxClick}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-800 text-sm font-medium"
              disabled={isProcessing || vault.data.loading}
            >
              MAX
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Available: {parseFloat(maxAmount).toFixed(4)} {isDeposit ? 'ACT' : 'shares'}
          </p>
        </div>

        {/* Fee Information */}
        <div className="bg-gray-50 rounded-md p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 flex items-center">
              <Percent className="w-4 h-4 mr-1" />
              {isDeposit ? 'Deposit' : 'Redemption'} Fee
            </span>
            <span className="font-medium">{parseFloat(feeRate).toFixed(2)}%</span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Fee Amount</span>
            <span className="font-medium">{feeAmount} ACT</span>
          </div>
          
          <div className="flex items-center justify-between text-sm border-t pt-2">
            <span className="text-gray-900 font-medium flex items-center">
              <DollarSign className="w-4 h-4 mr-1" />
              You {isDeposit ? 'Receive' : 'Get'}
            </span>
            <span className="font-semibold text-green-600">
              {previewAmount} {isDeposit ? 'shares' : 'ACT'}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={!isValid || isProcessing || vault.data.loading}
          className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
            isValid && !isProcessing && !vault.data.loading
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isProcessing ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processing...
            </div>
          ) : (
            buttonText
          )}
        </button>
      </form>
    </div>
  );
};

export default DepositRedeem;