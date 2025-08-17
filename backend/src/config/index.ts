import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface Config {
  // Server Configuration
  server: {
    port: number;
    host: string;
    nodeEnv: string;
  };

  // Database Configuration
  database: {
    url: string;
  };

  // JWT Configuration
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };

  // Blockchain Configuration
  blockchain: {
    rpcUrl: string;
    chainId: number;
    startBlock: number;
    eventProcessingInterval: number;
    eventBatchSize: number;
  };

  // Contract Addresses
  contracts: {
    accountToken: string;
    vault: string;
    feeController: string;
    stakingRewards: string;
  };

  // WebSocket Configuration
  websocket: {
    port: number;
    heartbeatInterval: number;
    maxConnections: number;
  };

  // CORS Configuration
  cors: {
    origin: string[];
    credentials: boolean;
  };

  // Rate Limiting
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };

  // Logging
  logging: {
    level: string;
    format: string;
  };

  // Redis (optional)
  redis?: {
    url: string;
    password?: string;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || 'localhost',
    nodeEnv: process.env.NODE_ENV || 'development',
  },

  database: {
    url: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/tokenized_trading',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-in-production',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  blockchain: {
    rpcUrl: process.env.ETHEREUM_RPC_URL || 'http://localhost:8545',
    chainId: parseInt(process.env.CHAIN_ID || '31337', 10),
    startBlock: parseInt(process.env.START_BLOCK || '0', 10),
    eventProcessingInterval: parseInt(process.env.EVENT_PROCESSING_INTERVAL || '5000', 10),
    eventBatchSize: parseInt(process.env.EVENT_BATCH_SIZE || '100', 10),
  },

  contracts: {
    accountToken: process.env.ACCOUNT_TOKEN_ADDRESS || '',
    vault: process.env.VAULT_ADDRESS || '',
    feeController: process.env.FEE_CONTROLLER_ADDRESS || '',
    stakingRewards: process.env.STAKING_REWARDS_ADDRESS || '',
  },

  websocket: {
    port: parseInt(process.env.WS_PORT || '3001', 10),
    heartbeatInterval: parseInt(process.env.WS_HEARTBEAT_INTERVAL || '30000', 10),
    maxConnections: parseInt(process.env.WS_MAX_CONNECTIONS || '1000', 10),
  },

  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined',
  },
};

// Add Redis configuration if URL is provided
if (process.env.REDIS_URL) {
  config.redis = {
    url: process.env.REDIS_URL,
    password: process.env.REDIS_PASSWORD,
  };
}

// Validation function
export function validateConfig(): void {
  const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Validate JWT secrets are different
  if (config.jwt.secret === config.jwt.refreshSecret) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different');
  }

  // Validate contract addresses in production
  if (config.server.nodeEnv === 'production') {
    const contractAddresses = Object.values(config.contracts);
    const emptyAddresses = contractAddresses.filter(addr => !addr);
    
    if (emptyAddresses.length > 0) {
      console.warn('Some contract addresses are not set. This may cause issues in production.');
    }
  }
}

export default config;