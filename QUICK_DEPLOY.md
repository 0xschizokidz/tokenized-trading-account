# Quick Deployment Guide

## 🚀 Deploy to Testnet (Sepolia)

### Prerequisites
- Node.js 18+ installed
- Foundry installed (`curl -L https://foundry.paradigm.xyz | bash && foundryup`)
- Testnet ETH in your wallet (get from [Sepolia Faucet](https://sepoliafaucet.com/))
- Infura or Alchemy RPC URL

### Step 1: Configure Environment
```bash
# Copy environment template
cp .env.testnet .env

# Edit .env with your values:
# - PRIVATE_KEY (without 0x prefix)
# - SEPOLIA_RPC_URL
# - ETHERSCAN_API_KEY (optional, for verification)
```

### Step 2: Deploy Smart Contracts
```bash
# Run the deployment script
./deploy-testnet.sh
```

This will:
- Build all contracts
- Deploy to Sepolia testnet
- Verify contracts on Etherscan (if API key provided)
- Save addresses to `deployments/sepolia.json`

### Step 3: Deploy Frontend
```bash
cd frontend

# Install Vercel CLI
npm i -g vercel

# Build and deploy
npm run build
vercel --prod
```

Set these environment variables in Vercel:
- `VITE_CHAIN_ID=11155111`
- `VITE_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID`
- `VITE_ACCOUNT_TOKEN_ADDRESS=` (from deployments/sepolia.json)
- `VITE_VAULT_ADDRESS=` (from deployments/sepolia.json)
- `VITE_STAKING_REWARDS_ADDRESS=` (from deployments/sepolia.json)
- `VITE_FEE_CONTROLLER_ADDRESS=` (from deployments/sepolia.json)
- `VITE_BACKEND_URL=` (your backend URL)
- `VITE_WEBSOCKET_URL=` (your WebSocket URL)

## 🔧 Deploy Backend (Optional)

### Railway Deployment
1. Connect GitHub repo to Railway
2. Set environment variables:
   ```
   DATABASE_URL=postgresql://...
   ETH_RPC_URL=https://sepolia.infura.io/v3/...
   NODE_ENV=production
   ```
3. Deploy automatically

### Heroku Deployment
```bash
cd backend
heroku create your-app-name
heroku addons:create heroku-postgresql:mini
heroku config:set ETH_RPC_URL=https://sepolia.infura.io/v3/...
git push heroku main
```

## 📋 Post-Deployment Checklist

- [ ] Smart contracts deployed and verified
- [ ] Frontend deployed with correct contract addresses
- [ ] Backend deployed (if using)
- [ ] Test wallet connection on testnet
- [ ] Test deposit/redemption with testnet USDC
- [ ] Test staking functionality
- [ ] Monitor for any errors

## 🔗 Useful Links

- **Sepolia Etherscan**: https://sepolia.etherscan.io/
- **Sepolia Faucet**: https://sepoliafaucet.com/
- **Testnet USDC**: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
- **MetaMask Sepolia**: Add network with Chain ID `11155111`

## 🆘 Troubleshooting

### Common Issues
1. **Insufficient funds**: Get more ETH from faucet
2. **RPC errors**: Check your Infura/Alchemy URL
3. **Verification failed**: Check Etherscan API key
4. **Frontend not connecting**: Verify contract addresses in environment variables

### Getting Help
- Check deployment logs for specific errors
- Verify all environment variables are set correctly
- Ensure wallet has sufficient testnet ETH
- Test contracts individually on Etherscan

---

**Ready to deploy to mainnet?** See `PRODUCTION_DEPLOYMENT.md` for comprehensive production deployment guide.