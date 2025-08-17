import { WebSocketServer } from 'ws';
interface WebSocketMessage {
    type: string;
    data?: any;
    error?: string;
}
export declare class WebSocketService {
    private wss;
    private prisma;
    private clients;
    private heartbeatInterval;
    constructor(wss: WebSocketServer);
    private setupWebSocketServer;
    private handleMessage;
    private authenticateClient;
    private handleSubscription;
    private handleUnsubscription;
    private removeClient;
    private sendMessage;
    private sendError;
    private startHeartbeat;
    broadcastToUser(userId: string, message: WebSocketMessage): void;
    broadcastToAll(message: WebSocketMessage): void;
    broadcastTransactionUpdate(userId: string, transaction: any): void;
    broadcastStakeUpdate(userId: string, stake: any): void;
    broadcastEventUpdate(userId: string, event: any): void;
    getConnectedUsers(): string[];
    getConnectionCount(): number;
    close(): void;
}
export {};
//# sourceMappingURL=WebSocketService.d.ts.map