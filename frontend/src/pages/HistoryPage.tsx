import React from 'react';
import TransactionHistory from '../components/TransactionHistory';

const HistoryPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Transaction History</h1>
        <p className="text-gray-600">
          View and filter your complete transaction history across all platform activities.
        </p>
      </div>
      
      <TransactionHistory />
    </div>
  );
};

export default HistoryPage;