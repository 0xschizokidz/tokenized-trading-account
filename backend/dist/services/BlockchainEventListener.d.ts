import { PrismaClient } from '@prisma/client';
import { WebSocketService } from './WebSocketService';
export declare class BlockchainEventListener {
    private provider;
    private prisma;
    private wsService;
    private contracts;
    private isRunning;
    private lastProcessedBlock;
    private processingInterval;
    constructor(prisma: PrismaClient, wsService: WebSocketService);
    start(): Promise<void>;
    stop(): Promise<void>;
    private loadContracts;
    private getStartingBlock;
    private startProcessing;
    private processNewBlocks;
    private processContractEvents;
    private processLog;
    private serializeEventData;
    private saveEvent;
}
//# sourceMappingURL=BlockchainEventListener.d.ts.map