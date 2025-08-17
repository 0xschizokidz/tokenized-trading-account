# Deployment Documentation

## Development Environment Setup

### Prerequisites
- Node.js and npm installed
- PostgreSQL database running
- Foundry toolkit installed

### Local Blockchain (Anvil)

Start the local blockchain:
```bash
anvil
```

Default configuration:
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: 31337
- Default accounts with 10,000 ETH each

### Contract Deployment

Deploy contracts to local Anvil network:
```bash
forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast
```

## Deployed Contract Addresses (Local Development)

### Implementation Contracts
- **AccountToken Implementation**: `0x5FbDB2315678afecb367f032d93F642f64180aa3`
- **FeeController Implementation**: `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512`
- **Vault Implementation**: `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0`
- **StakingRewards Implementation**: `0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9`

### Proxy Contracts (Main Interfaces)
- **AccountToken Proxy**: `0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9`
- **FeeController Proxy**: `0x5FC8d32690cc91D4c39d9d3abcBD16989F875707`
- **Vault Proxy**: `0x0165878A594ca255338adfa4d48449f69242Eb8F`
- **StakingRewards Proxy**: `0xa513E6E4b8f2a923D98304ec87F64353C4D5C853`

## Configuration

### Initial Settings

#### FeeController
- **Admin**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (Deployer)
- **Fee Recipient**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Deposit Fee Rate**: 100 basis points (1%)
- **Redemption Fee Rate**: 50 basis points (0.5%)
- **Staking Fee Rate**: 25 basis points (0.25%)
- **Fees Enabled**: true

#### AccountToken
- **Name**: "Account Token"
- **Symbol**: "ACCT"
- **Admin**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Initial Supply**: 0 tokens
- **Decimals**: 18

#### Vault
- **Admin**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Underlying Asset**: `0x0000000000000000000000000000000000000001` (Mock)
- **Minimum Deposit**: 1000 wei
- **Minimum Redemption**: 500 wei

#### StakingRewards
- **Admin**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Staking Token**: AccountToken Proxy (`0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9`)
- **Reward Token**: FeeController Proxy (`0x5FC8d32690cc91D4c39d9d3abcBD16989F875707`)
- **Rewards Duration**: 30 days (2,592,000 seconds)

### Access Control Roles

All contracts use OpenZeppelin's AccessControl with the following roles:
- **DEFAULT_ADMIN_ROLE**: Full administrative access
- **PAUSER_ROLE**: Can pause/unpause contract operations
- **MINTER_ROLE**: Can mint new tokens (AccountToken only)

## Backend Configuration

### Environment Variables
Create a `.env` file in the `backend/` directory:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/tokenized_trading"
ETH_RPC_URL="http://127.0.0.1:8545"
PORT=3000
```

### Database Setup
```bash
cd backend
npm install
npx prisma migrate dev
npx prisma generate
```

### Start Backend Server
```bash
cd backend
npm run dev
```

Server will be available at `http://localhost:3000`

## API Endpoints

### REST API
- `GET /api/health` - Health check
- `GET /api/accounts` - List all accounts
- `POST /api/accounts` - Create new account
- `GET /api/accounts/:id` - Get account details
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account

### WebSocket
- `ws://localhost:3000` - Real-time blockchain event updates

## Testing

### Smart Contract Tests
```bash
forge test
```

### Integration Testing
```bash
node test-integration.js
```

### Backend API Testing
Use tools like Postman or curl to test the REST endpoints.

## Development Workflow

1. Start Anvil blockchain: `anvil`
2. Deploy contracts: `forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast`
3. Start backend server: `cd backend && npm run dev`
4. Run integration tests: `node test-integration.js`

## Notes

- All addresses are for local development only
- Private keys and mnemonics are from Anvil's default test accounts
- For production deployment, use proper environment variables and secure key management
- The mock underlying asset address should be replaced with a real token address in production