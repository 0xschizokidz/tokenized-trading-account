import React from 'react';
import AdminPanel from '../components/AdminPanel';

const AdminPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Administration</h1>
        <p className="text-gray-600">
          Manage platform settings, fees, and contract administration. Access restricted to authorized administrators.
        </p>
      </div>
      
      <AdminPanel />
    </div>
  );
};

export default AdminPage;