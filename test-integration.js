const { ethers } = require('ethers');
const WebSocket = require('ws');

// Contract addresses from deployment
const ACCOUNT_TOKEN_ADDRESS = '0x5FC8d32690cc91D4c39d9d3abcBD16989F875707';
const VAULT_ADDRESS = '0x0165878A594ca255338adfa4d48449f69242Eb8F';
const STAKING_REWARDS_ADDRESS = '0xa513E6E4b8f2a923D98304ec87F64353C4D5C853';
const FEE_CONTROLLER_ADDRESS = '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9';

// Anvil RPC and private key
const RPC_URL = 'http://127.0.0.1:8545';
const PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

// Backend WebSocket URL
const WS_URL = 'ws://localhost:3006';

// Simple ABI for testing (just the functions we need)
const ACCOUNT_TOKEN_ABI = [
  'function mint(address to, uint256 amount) external',
  'function balanceOf(address account) external view returns (uint256)',
  'function transfer(address to, uint256 amount) external returns (bool)',
  'event Transfer(address indexed from, address indexed to, uint256 value)'
];

const VAULT_ABI = [
  'function deposit(uint256 amount) external',
  'function redeem(uint256 shares) external',
  'event Deposit(address indexed user, uint256 amount, uint256 shares)',
  'event Redeem(address indexed user, uint256 shares, uint256 amount)'
];

async function testContractIntegration() {
  console.log('🚀 Starting contract integration test...');
  
  // Setup provider and signer
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const signer = new ethers.Wallet(PRIVATE_KEY, provider);
  const signerAddress = await signer.getAddress();
  
  console.log(`📝 Using account: ${signerAddress}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await provider.getBalance(signerAddress))} ETH`);
  
  // Connect to contracts
  const accountToken = new ethers.Contract(ACCOUNT_TOKEN_ADDRESS, ACCOUNT_TOKEN_ABI, signer);
  const vault = new ethers.Contract(VAULT_ADDRESS, VAULT_ABI, signer);
  
  console.log('\n📋 Contract Addresses:');
  console.log(`AccountToken: ${ACCOUNT_TOKEN_ADDRESS}`);
  console.log(`Vault: ${VAULT_ADDRESS}`);
  console.log(`StakingRewards: ${STAKING_REWARDS_ADDRESS}`);
  console.log(`FeeController: ${FEE_CONTROLLER_ADDRESS}`);
  
  // Connect to WebSocket to monitor events
  const ws = new WebSocket(WS_URL);
  const events = [];
  
  ws.on('open', () => {
    console.log('\n🔌 Connected to backend WebSocket');
  });
  
  ws.on('message', (data) => {
    const message = JSON.parse(data.toString());
    console.log('📡 Received WebSocket message:', message);
    events.push(message);
  });
  
  ws.on('error', (error) => {
    console.log('❌ WebSocket error:', error.message);
  });
  
  // Wait for WebSocket connection
  await new Promise(resolve => {
    ws.on('open', resolve);
    setTimeout(resolve, 2000); // Fallback timeout
  });
  
  try {
    console.log('\n🔄 Testing contract interactions...');
    
    // Test 1: Mint tokens
    console.log('\n1️⃣ Minting 1000 tokens...');
    const mintAmount = ethers.parseUnits('1000', 18);
    const mintTx = await accountToken.mint(signerAddress, mintAmount);
    console.log(`📤 Mint transaction: ${mintTx.hash}`);
    await mintTx.wait();
    
    // Check balance
    const balance = await accountToken.balanceOf(signerAddress);
    console.log(`💰 Token balance: ${ethers.formatUnits(balance, 18)} tokens`);
    
    // Wait a bit for events to be processed
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('\n✅ Contract integration test completed!');
    console.log(`📊 Total WebSocket events received: ${events.length}`);
    
    if (events.length > 0) {
      console.log('🎉 Backend successfully detected blockchain events!');
    } else {
      console.log('⚠️  No events detected by backend - check event listener configuration');
    }
    
  } catch (error) {
    console.error('❌ Error during contract interaction:', error.message);
  } finally {
    ws.close();
  }
}

// Run the test
testContractIntegration().catch(console.error);