"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketService = void 0;
const ws_1 = require("ws");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
class WebSocketService {
    constructor(wss) {
        this.wss = wss;
        this.prisma = new client_1.PrismaClient();
        this.clients = new Map();
        this.setupWebSocketServer();
        this.startHeartbeat();
    }
    setupWebSocketServer() {
        this.wss.on('connection', async (ws, request) => {
            console.log('New WebSocket connection');
            ws.isAlive = true;
            ws.on('pong', () => {
                ws.isAlive = true;
            });
            ws.on('message', async (message) => {
                try {
                    const data = JSON.parse(message);
                    await this.handleMessage(ws, data);
                }
                catch (error) {
                    console.error('WebSocket message parsing error:', error);
                    this.sendError(ws, 'Invalid message format');
                }
            });
            ws.on('close', () => {
                console.log('WebSocket connection closed');
                this.removeClient(ws);
            });
            ws.on('error', (error) => {
                console.error('WebSocket error:', error);
                this.removeClient(ws);
            });
            this.sendMessage(ws, {
                type: 'connection',
                data: { message: 'Connected to Tokenized Trading Account WebSocket' }
            });
        });
    }
    async handleMessage(ws, message) {
        switch (message.type) {
            case 'auth':
                await this.authenticateClient(ws, message.token);
                break;
            case 'subscribe':
                this.handleSubscription(ws, message.channels);
                break;
            case 'unsubscribe':
                this.handleUnsubscription(ws, message.channels);
                break;
            case 'ping':
                this.sendMessage(ws, { type: 'pong' });
                break;
            default:
                this.sendError(ws, 'Unknown message type');
        }
    }
    async authenticateClient(ws, token) {
        try {
            if (!token) {
                this.sendError(ws, 'Token required for authentication');
                return;
            }
            const jwtSecret = process.env.JWT_SECRET;
            if (!jwtSecret) {
                this.sendError(ws, 'Server configuration error');
                return;
            }
            const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
            const user = await this.prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { id: true, address: true, isActive: true }
            });
            if (!user || !user.isActive) {
                this.sendError(ws, 'Invalid or inactive user');
                return;
            }
            ws.userId = user.id;
            ws.address = user.address;
            if (!this.clients.has(user.id)) {
                this.clients.set(user.id, new Set());
            }
            this.clients.get(user.id).add(ws);
            this.sendMessage(ws, {
                type: 'auth_success',
                data: { userId: user.id, address: user.address }
            });
            console.log(`WebSocket client authenticated: ${user.address}`);
        }
        catch (error) {
            console.error('WebSocket authentication error:', error);
            this.sendError(ws, 'Authentication failed');
        }
    }
    handleSubscription(ws, channels) {
        if (!ws.userId) {
            this.sendError(ws, 'Authentication required');
            return;
        }
        this.sendMessage(ws, {
            type: 'subscription_success',
            data: { channels }
        });
    }
    handleUnsubscription(ws, channels) {
        if (!ws.userId) {
            this.sendError(ws, 'Authentication required');
            return;
        }
        this.sendMessage(ws, {
            type: 'unsubscription_success',
            data: { channels }
        });
    }
    removeClient(ws) {
        if (ws.userId && this.clients.has(ws.userId)) {
            const userClients = this.clients.get(ws.userId);
            userClients.delete(ws);
            if (userClients.size === 0) {
                this.clients.delete(ws.userId);
            }
        }
    }
    sendMessage(ws, message) {
        if (ws.readyState === ws_1.WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
        }
    }
    sendError(ws, error) {
        this.sendMessage(ws, { type: 'error', error });
    }
    startHeartbeat() {
        this.heartbeatInterval = setInterval(() => {
            this.wss.clients.forEach((ws) => {
                if (!ws.isAlive) {
                    console.log('Terminating dead WebSocket connection');
                    return ws.terminate();
                }
                ws.isAlive = false;
                ws.ping();
            });
        }, 30000);
    }
    broadcastToUser(userId, message) {
        const userClients = this.clients.get(userId);
        if (userClients) {
            userClients.forEach(ws => {
                this.sendMessage(ws, message);
            });
        }
    }
    broadcastToAll(message) {
        this.clients.forEach(userClients => {
            userClients.forEach(ws => {
                this.sendMessage(ws, message);
            });
        });
    }
    broadcastTransactionUpdate(userId, transaction) {
        this.broadcastToUser(userId, {
            type: 'transaction_update',
            data: { transaction }
        });
    }
    broadcastStakeUpdate(userId, stake) {
        this.broadcastToUser(userId, {
            type: 'stake_update',
            data: { stake }
        });
    }
    broadcastEventUpdate(userId, event) {
        this.broadcastToUser(userId, {
            type: 'blockchain_event',
            data: { event }
        });
    }
    getConnectedUsers() {
        return Array.from(this.clients.keys());
    }
    getConnectionCount() {
        let count = 0;
        this.clients.forEach(userClients => {
            count += userClients.size;
        });
        return count;
    }
    close() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }
        this.wss.clients.forEach(ws => {
            ws.terminate();
        });
        this.clients.clear();
    }
}
exports.WebSocketService = WebSocketService;
//# sourceMappingURL=WebSocketService.js.map