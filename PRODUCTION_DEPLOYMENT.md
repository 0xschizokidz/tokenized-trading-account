# Production Deployment Guide

This guide covers deploying the Tokenized Trading Account application to production environments.

## 🚀 Quick Deployment Options

### Option 1: Vercel (Recommended for Frontend)

1. **Prepare the frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy to Vercel:**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel --prod
   ```

3. **Set environment variables in Vercel dashboard:**
   - `VITE_CHAIN_ID`: Network chain ID (1 for mainnet, 11155111 for Sepolia)
   - `VITE_RPC_URL`: Your RPC endpoint (Infura, Alchemy, etc.)
   - `VITE_ACCOUNT_TOKEN_ADDRESS`: Deployed AccountToken contract address
   - `VITE_VAULT_ADDRESS`: Deployed Vault contract address
   - `VITE_STAKING_REWARDS_ADDRESS`: Deployed StakingRewards contract address
   - `VITE_FEE_CONTROLLER_ADDRESS`: Deployed FeeController contract address
   - `VITE_BACKEND_URL`: Your backend API URL
   - `VITE_WEBSOCKET_URL`: Your WebSocket URL

### Option 2: Netlify

1. **Build the frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy via Netlify CLI:**
   ```bash
   # Install Netlify CLI
   npm i -g netlify-cli
   
   # Deploy
   netlify deploy --prod --dir=dist
   ```

### Option 3: Traditional Hosting (Apache/Nginx)

1. **Build the frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Upload the `dist/` folder to your web server**

3. **Configure your web server for SPA routing**

## 📋 Pre-Deployment Checklist

### Smart Contracts
- [ ] Deploy contracts to target network (testnet/mainnet)
- [ ] Verify contracts on Etherscan
- [ ] Configure proper access controls and roles
- [ ] Set appropriate fee rates
- [ ] Test all contract functions

### Frontend
- [ ] Update environment variables for production
- [ ] Test build process (`npm run build`)
- [ ] Verify all contract addresses are correct
- [ ] Test wallet connections on target network
- [ ] Optimize bundle size if needed

### Backend
- [ ] Set up production database
- [ ] Configure environment variables
- [ ] Set up SSL certificates
- [ ] Configure CORS for frontend domain
- [ ] Set up monitoring and logging

## 🔧 Smart Contract Deployment

### Testnet Deployment (Sepolia)

1. **Set up environment:**
   ```bash
   # Create .env file in project root
   echo "PRIVATE_KEY=your_private_key_here" > .env
   echo "SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID" >> .env
   ```

2. **Deploy contracts:**
   ```bash
   forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast --verify
   ```

3. **Update frontend environment variables with deployed addresses**

### Mainnet Deployment

⚠️ **IMPORTANT**: Mainnet deployment requires extra security measures:

1. **Security audit** of smart contracts
2. **Multi-signature wallet** for admin functions
3. **Gradual rollout** with limited initial caps
4. **Emergency pause mechanisms** tested

```bash
# Deploy to mainnet (use with extreme caution)
forge script script/Deploy.s.sol --rpc-url $MAINNET_RPC_URL --broadcast --verify
```

## 🖥️ Backend Deployment

### Option 1: Railway

1. **Connect your GitHub repository to Railway**
2. **Set environment variables:**
   ```
   DATABASE_URL=postgresql://...
   ETH_RPC_URL=https://mainnet.infura.io/v3/...
   PORT=3000
   NODE_ENV=production
   ```
3. **Deploy automatically on push**

### Option 2: Heroku

1. **Create Heroku app:**
   ```bash
   heroku create your-app-name
   ```

2. **Add PostgreSQL addon:**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

3. **Set environment variables:**
   ```bash
   heroku config:set ETH_RPC_URL=https://mainnet.infura.io/v3/...
   heroku config:set NODE_ENV=production
   ```

4. **Deploy:**
   ```bash
   git push heroku main
   ```

### Option 3: VPS/Cloud Server

1. **Set up Node.js and PostgreSQL**
2. **Clone repository and install dependencies**
3. **Set up PM2 for process management:**
   ```bash
   npm i -g pm2
   pm2 start dist/index.js --name "tokenized-trading-backend"
   pm2 startup
   pm2 save
   ```
4. **Set up reverse proxy (Nginx)**
5. **Configure SSL with Let's Encrypt**

## 🔒 Security Considerations

### Smart Contracts
- Use multi-signature wallets for admin functions
- Implement timelock for critical parameter changes
- Set up monitoring for unusual activity
- Regular security audits

### Frontend
- Use HTTPS only
- Implement Content Security Policy (CSP)
- Regular dependency updates
- Environment variable validation

### Backend
- Use environment variables for secrets
- Implement rate limiting
- Set up proper CORS policies
- Regular security updates
- Database connection encryption

## 📊 Monitoring and Analytics

### Recommended Tools
- **Frontend**: Sentry for error tracking
- **Backend**: DataDog or New Relic for APM
- **Smart Contracts**: Tenderly for transaction monitoring
- **Uptime**: Pingdom or UptimeRobot

### Key Metrics to Monitor
- Transaction success rates
- Gas usage patterns
- User wallet connection rates
- API response times
- Error rates and types

## 🔄 CI/CD Pipeline

### GitHub Actions Example

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install and build
        run: |
          cd frontend
          npm ci
          npm run build
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          working-directory: ./frontend
```

## 🚨 Emergency Procedures

### Frontend Issues
1. Rollback to previous Vercel deployment
2. Update DNS if needed
3. Communicate with users via status page

### Smart Contract Issues
1. Use emergency pause function if available
2. Contact users through official channels
3. Prepare upgrade or migration if necessary

### Backend Issues
1. Scale up server resources
2. Enable maintenance mode
3. Restore from database backup if needed

## 📞 Support and Maintenance

### Regular Tasks
- [ ] Monitor gas prices and adjust recommendations
- [ ] Update dependencies monthly
- [ ] Review and rotate API keys quarterly
- [ ] Backup database daily
- [ ] Test disaster recovery procedures

### Performance Optimization
- Implement caching strategies
- Optimize database queries
- Use CDN for static assets
- Monitor and optimize bundle sizes

---

## 🎯 Next Steps

1. Choose your deployment platform
2. Set up monitoring and alerts
3. Configure CI/CD pipeline
4. Plan gradual rollout strategy
5. Prepare user documentation

For questions or issues, refer to the main README.md or create an issue in the repository.