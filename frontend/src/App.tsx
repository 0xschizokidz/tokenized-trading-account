import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Web3Provider } from './contexts/Web3Context';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DepositRedeemPage from './pages/DepositRedeemPage';
import StakingPage from './pages/StakingPage';
import HistoryPage from './pages/HistoryPage';
import AdminPage from './pages/AdminPage';





function App() {
  return (
    <Web3Provider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/vault" element={<DepositRedeemPage />} />
            <Route path="/staking" element={<StakingPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </Layout>
      </Router>
    </Web3Provider>
  );
}

export default App;
