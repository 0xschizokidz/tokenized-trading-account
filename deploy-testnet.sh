#!/bin/bash

# Testnet Deployment Script
# This script deploys the smart contracts to Sepolia testnet

set -e  # Exit on any error

echo "🚀 Starting Testnet Deployment..."

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "❌ Error: .env file not found!"
    echo "Please copy .env.testnet to .env and fill in your values:"
    echo "cp .env.testnet .env"
    echo "Then edit .env with your private key and RPC URL"
    exit 1
fi

# Source environment variables
source .env

# Check required environment variables
if [ -z "$PRIVATE_KEY" ]; then
    echo "❌ Error: PRIVATE_KEY not set in .env file"
    exit 1
fi

if [ -z "$SEPOLIA_RPC_URL" ]; then
    echo "❌ Error: SEPOLIA_RPC_URL not set in .env file"
    exit 1
fi

echo "✅ Environment variables loaded"
echo "📡 RPC URL: $SEPOLIA_RPC_URL"

# Check if foundry is installed
if ! command -v forge &> /dev/null; then
    echo "❌ Error: Foundry not found. Please install it first:"
    echo "curl -L https://foundry.paradigm.xyz | bash"
    echo "foundryup"
    exit 1
fi

echo "✅ Foundry found"

# Build contracts
echo "🔨 Building contracts..."
forge build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "✅ Contracts built successfully"

# Deploy contracts
echo "🚀 Deploying contracts to Sepolia testnet..."

if [ -n "$ETHERSCAN_API_KEY" ]; then
    echo "📝 Contract verification enabled"
    forge script script/DeployTestnet.s.sol:DeployTestnetScript \
        --rpc-url $SEPOLIA_RPC_URL \
        --broadcast \
        --verify \
        --etherscan-api-key $ETHERSCAN_API_KEY \
        -vvvv
else
    echo "⚠️  Contract verification disabled (ETHERSCAN_API_KEY not set)"
    forge script script/DeployTestnet.s.sol:DeployTestnetScript \
        --rpc-url $SEPOLIA_RPC_URL \
        --broadcast \
        -vvvv
fi

if [ $? -eq 0 ]; then
    echo "✅ Deployment successful!"
    echo "📄 Check deployments/sepolia.json for contract addresses"
    echo ""
    echo "🔗 Next steps:"
    echo "1. Update frontend/.env with the deployed contract addresses"
    echo "2. Deploy frontend to Vercel with testnet configuration"
    echo "3. Test the application on Sepolia testnet"
    echo ""
    echo "📋 Useful links:"
    echo "- Sepolia Etherscan: https://sepolia.etherscan.io/"
    echo "- Sepolia Faucet: https://sepoliafaucet.com/"
    echo "- Testnet USDC: https://sepolia.etherscan.io/address/0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"
else
    echo "❌ Deployment failed!"
    echo "Please check the error messages above and try again."
    exit 1
fi