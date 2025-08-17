"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateConfig = validateConfig;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const config = {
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
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    },
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: process.env.LOG_FORMAT || 'combined',
    },
};
if (process.env.REDIS_URL) {
    config.redis = {
        url: process.env.REDIS_URL,
        password: process.env.REDIS_PASSWORD,
    };
}
function validateConfig() {
    const requiredEnvVars = [
        'DATABASE_URL',
        'JWT_SECRET',
        'JWT_REFRESH_SECRET',
    ];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    if (missingVars.length > 0) {
        throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }
    if (config.jwt.secret === config.jwt.refreshSecret) {
        throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different');
    }
    if (config.server.nodeEnv === 'production') {
        const contractAddresses = Object.values(config.contracts);
        const emptyAddresses = contractAddresses.filter(addr => !addr);
        if (emptyAddresses.length > 0) {
            console.warn('Some contract addresses are not set. This may cause issues in production.');
        }
    }
}
exports.default = config;
//# sourceMappingURL=index.js.map