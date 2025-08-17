# IMPLEMENTATION_GUIDE.md

This document is the full implementation guide for the **Tokenised Trading
Account System (Portfolio Project)**. It merges the step-by-step roadmap,
system architecture, contracts, backend, frontend, deployment, security, CI/CD,
and appendices into one markdown file.

---

## Overview

A production-style portfolio project that demonstrates enterprise-grade
ERC-20 lifecycle management, tokenised accounts, real-time event listeners,
and DeFi-style mechanics. Designed to mirror requirements found in senior
blockchain roles (upgradeable contracts, event-driven backends, WebSocket node
integration, security, and monitoring).

---

## 0) TL;DR Timeline

**Week 1:** Contracts (ERC20 upgradeable + Vault + Staking + Fee logic) →
unit tests → local Anvil node.

**Week 2:** Backend listener (Node.js + ethers.js + WebSocket) → Postgres +
Prisma → API routes → integration tests.

**Week 3:** Frontend (Next.js + Wagmi/RainbowKit) → real-time updates
(Socket.IO) → charts → end-to-end tests.

**Week 4 (polish):** Security checks (Slither/Foundry), gas reports, docs,
dashboards, and CI/CD.

Deliverables: Deployed contracts (Sepolia/Polygon Amoy), working dashboard,
seed scripts, and a polished README.

---

## 1) System Architecture

- **AccountToken (ERC20Upgradeable)** — upgradeable ERC-20 with access
  control, pausable, snapshot, and EIP-2612 permits.
- **Vault** — handles deposits/withdrawals, mints/burns AccountToken 1:1
  (minus fees).
- **StakingRewards** — stake AccountToken to earn rewards; integrates with
  fees.
- **FeeController** — configurable fees (deposit, redemption, performance).
- **Backend Listener** — Node.js service subscribing via WebSocket to
  contract events; writes to Postgres and emits via Socket.IO.
- **Web App** — Next.js + Wagmi/RainbowKit for wallet connection, portfolio
  views, and charts.

### ASCII Diagram

```
[User] ←→ [Web App] ←→ [Backend API]
   ↓           ↓            ↓
[Wallet] → [Contracts] → [WebSocket Listener]
              ↓              ↓
         [Blockchain]    [Database]
```

---

## 2) Smart Contracts

### AccountToken.sol (ERC20Upgradeable)

```solidity
// Key features:
// - OpenZeppelin ERC20Upgradeable, AccessControlUpgradeable, PausableUpgradeable
// - EIP-2612 permits for gasless approvals
// - Snapshot functionality for governance/rewards
// - MINTER_ROLE, PAUSER_ROLE, UPGRADER_ROLE
```

### Vault.sol

```solidity
// Core deposit/withdrawal logic:
// - deposit(uint256 amount) → mints AccountToken
// - redeem(uint256 shares) → burns AccountToken, returns underlying
// - Integrates with FeeController for fee calculations
// - Emergency pause functionality
```

### StakingRewards.sol

```solidity
// Staking mechanics:
// - stake(uint256 amount) → lock AccountToken, earn rewards
// - unstake(uint256 amount) → unlock AccountToken
// - claimRewards() → distribute accumulated rewards
// - Reward rate configurable by admin
```

### FeeController.sol

```solidity
// Fee management:
// - setDepositFee(uint256 bps) → basis points (100 = 1%)
// - setRedemptionFee(uint256 bps)
// - setPerformanceFee(uint256 bps)
// - Fee collection and distribution logic
```

---

## 3) Backend Architecture

### Event Listener Service

```javascript
// WebSocket connection to blockchain node
// Listens for contract events:
// - Transfer, Deposit, Withdrawal, Stake, Unstake
// - Processes events idempotently
// - Updates database and emits to frontend via Socket.IO
```

### Database Schema (Prisma)

```prisma
model User {
  id        String   @id @default(cuid())
  address   String   @unique
  balance   Decimal
  staked    Decimal
  rewards   Decimal
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Transaction {
  id          String   @id @default(cuid())
  hash        String   @unique
  type        String   // deposit, withdrawal, stake, unstake
  amount      Decimal
  userAddress String
  blockNumber Int
  timestamp   DateTime
}
```

### API Routes

```javascript
// GET /api/user/:address - User portfolio data
// GET /api/transactions/:address - Transaction history
// GET /api/stats - Global system statistics
// POST /api/simulate - Simulate transaction outcomes
```

---

## 4) Frontend Architecture

### Tech Stack

- **Next.js 14** with App Router
- **Wagmi v2** + **RainbowKit** for wallet connection
- **Socket.IO** for real-time updates
- **Chart.js** or **Recharts** for data visualization
- **Tailwind CSS** for styling

### Key Components

```typescript
// components/WalletConnect.tsx - Wallet connection UI
// components/Portfolio.tsx - User balance and staking info
// components/TransactionHistory.tsx - Recent transactions
// components/Charts.tsx - Performance and analytics charts
// components/StakingInterface.tsx - Stake/unstake controls
```

### Real-time Updates

```javascript
// Socket.IO integration for live data
// Subscribes to: balance_update, new_transaction, staking_update
// Updates UI without page refresh
```

---

## 5) Development Workflow

### Week 1: Smart Contracts

1. **Setup Foundry project**
   ```bash
   forge init
   forge install OpenZeppelin/openzeppelin-contracts-upgradeable
forge install OpenZeppelin/openzeppelin-contracts
   ```

2. **Implement contracts**
   - AccountToken.sol with upgradeability
   - Vault.sol with deposit/redeem logic
   - StakingRewards.sol with reward distribution
   - FeeController.sol with configurable fees

3. **Write comprehensive tests**
   ```bash
   forge test
   forge coverage
   ```

4. **Deploy to local network**
   ```bash
   npx forge node
   forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --broadcast
   ```

### Week 2: Backend Development

1. **Setup Node.js project**
   ```bash
   npm init -y
   npm install express prisma ethers ws socket.io
   ```

2. **Database setup**
   ```bash
   npx prisma init
   npx prisma migrate dev
   ```

3. **Event listener implementation**
   - WebSocket connection to blockchain
   - Event processing and database updates
   - Socket.IO emission to frontend

4. **API routes development**
   - User data endpoints
   - Transaction history
   - System statistics

### Week 3: Frontend Development

1. **Next.js setup**
   ```bash
   npx create-next-app@latest --typescript --tailwind
   npm install wagmi @rainbow-me/rainbowkit
   ```

2. **Wallet integration**
   - RainbowKit configuration
   - Contract interaction hooks
   - Transaction handling

3. **UI components**
   - Portfolio dashboard
   - Staking interface
   - Transaction history
   - Real-time charts

4. **Socket.IO integration**
   - Real-time data updates
   - Event handling
   - UI state management

### Week 4: Polish & Deployment

1. **Security audit**
   ```bash
   slither contracts/
   npm run test:fuzz
   ```

2. **Performance optimization**
   - Gas optimization
   - Frontend bundle analysis
   - Database query optimization

3. **Documentation**
   - README.md with setup instructions
   - API documentation
   - Architecture diagrams

4. **Deployment**
   - Testnet deployment (Sepolia/Polygon Amoy)
   - Frontend deployment (Vercel/Netlify)
   - Backend deployment (Railway/Render)

---

## 6) Testing Strategy

### Smart Contract Tests

```javascript
// Unit tests for each contract
// Integration tests for contract interactions
// Upgrade tests for proxy functionality
// Gas optimization tests
// Fuzz testing with Foundry
```

### Backend Tests

```javascript
// API endpoint tests
// Database integration tests
// Event listener tests
// WebSocket connection tests
```

### Frontend Tests

```javascript
// Component unit tests with Jest/React Testing Library
// Integration tests with Playwright
// Wallet connection tests
// Real-time update tests
```

---

## 7) Build Steps

- **Contracts:** Foundry, OZ upgradeables, tests, gas report,
  coverage.
- **Backend:** Prisma migrations, WS listener, API routes, integration tests.
- **Frontend:** Wallet connection, contract reads/writes, Socket.IO
  subscription, charts.

---

## 8) Security & Reliability

- Static analysis (Slither, solhint), fuzz/property tests (Foundry/Echidna).
- AccessControl, Pausable, ReentrancyGuard.
- Upgrade tests with UUPS proxies.
- Backend confirmation depth (N blocks).

---

## 9) Observability

- Metrics: events/sec, WS reconnects, block lag, API latency.
- Logs: structured JSON.
- Dashboards: Grafana + Prometheus.
- Alerts: WS drop, lag, error spikes.

---

## 10) Demo Data & Seeding

- Script to mint TestUSDC, deposit, stake, claim, redeem.
- CLI to generate random demo traffic.

---

## 11) CI/CD

- GitHub Actions: contracts.yml, backend.yml, web.yml.
- Run lint, tests, coverage, Docker builds, deployments.

---

## 12) Acceptance Criteria

- Verified contracts on Etherscan.
- End-to-end flow works on testnet.
- Real-time dashboard updates within ~2s.
- CI pipelines passing.
- README + Loom demo.

---

## Appendices

### A) README.md Template
(see canvas section for full template)

### B) .env.example
(see canvas section for full template)

### C) Foundry Test Plan Checklist
- AccountToken tests (roles, pause, permit, upgrades)
- Vault tests (deposit/redeem, fees, reentrancy)
- Staking tests (stake, reward accrual, fees)
- Integration tests (conservation of assets)

### D) GitHub Actions Samples
(see canvas section)

### E) Seed & Demo Traffic Snippets
(see canvas section)

### F) Interview Walkthrough Script
1. Problem: tokenise deposits.
2. Architecture: Vault + AccountToken + Staking + FeeController.
3. Reliability: idempotent listener, confirmations.
4. Security: pause, roles, upgrade safety.
5. Demo: adjust fees live, show real-time events.

---

## License & Disclaimer
MIT license. For portfolio/demo only. Do not use with real funds.