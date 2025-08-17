interface Config {
    server: {
        port: number;
        host: string;
        nodeEnv: string;
    };
    database: {
        url: string;
    };
    jwt: {
        secret: string;
        expiresIn: string;
        refreshSecret: string;
        refreshExpiresIn: string;
    };
    blockchain: {
        rpcUrl: string;
        chainId: number;
        startBlock: number;
        eventProcessingInterval: number;
        eventBatchSize: number;
    };
    contracts: {
        accountToken: string;
        vault: string;
        feeController: string;
        stakingRewards: string;
    };
    websocket: {
        port: number;
        heartbeatInterval: number;
        maxConnections: number;
    };
    cors: {
        origin: string[];
        credentials: boolean;
    };
    rateLimit: {
        windowMs: number;
        maxRequests: number;
    };
    logging: {
        level: string;
        format: string;
    };
    redis?: {
        url: string;
        password?: string;
    };
}
declare const config: Config;
export declare function validateConfig(): void;
export default config;
//# sourceMappingURL=index.d.ts.map