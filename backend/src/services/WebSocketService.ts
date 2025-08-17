import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  address?: string;
  isAlive?: boolean;
}

interface WebSocketMessage {
  type: string;
  data?: any;
  error?: string;
}

export class WebSocketService {
  private wss: WebSocketServer;
  private prisma: PrismaClient;
  private clients: Map<string, Set<AuthenticatedWebSocket>>;
  private heartbeatInterval!: NodeJS.Timeout;

  constructor(wss: WebSocketServer) {
    this.wss = wss;
    this.prisma = new PrismaClient();
    this.clients = new Map();
    
    this.setupWebSocketServer();
    this.startHeartbeat();
  }

  private setupWebSocketServer() {
    this.wss.on('connection', async (ws: AuthenticatedWebSocket, request) => {
      console.log('New WebSocket connection');
      
      ws.isAlive = true;
      
      // Handle pong responses for heartbeat
      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', async (message: string) => {
        try {
          const data = JSON.parse(message);
          await this.handleMessage(ws, data);
        } catch (error) {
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

      // Send welcome message
      this.sendMessage(ws, {
        type: 'connection',
        data: { message: 'Connected to Tokenized Trading Account WebSocket' }
      });
    });
  }

  private async handleMessage(ws: AuthenticatedWebSocket, message: any) {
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

  private async authenticateClient(ws: AuthenticatedWebSocket, token: string) {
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

      const decoded = jwt.verify(token, jwtSecret) as any;
      
      // Verify user exists and is active
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, address: true, isActive: true }
      });

      if (!user || !user.isActive) {
        this.sendError(ws, 'Invalid or inactive user');
        return;
      }

      // Set user info on WebSocket
      ws.userId = user.id;
      ws.address = user.address;

      // Add to clients map
      if (!this.clients.has(user.id)) {
        this.clients.set(user.id, new Set());
      }
      this.clients.get(user.id)!.add(ws);

      this.sendMessage(ws, {
        type: 'auth_success',
        data: { userId: user.id, address: user.address }
      });

      console.log(`WebSocket client authenticated: ${user.address}`);
    } catch (error) {
      console.error('WebSocket authentication error:', error);
      this.sendError(ws, 'Authentication failed');
    }
  }

  private handleSubscription(ws: AuthenticatedWebSocket, channels: string[]) {
    if (!ws.userId) {
      this.sendError(ws, 'Authentication required');
      return;
    }

    // For now, we'll just acknowledge the subscription
    // In a full implementation, you'd track which channels each client is subscribed to
    this.sendMessage(ws, {
      type: 'subscription_success',
      data: { channels }
    });
  }

  private handleUnsubscription(ws: AuthenticatedWebSocket, channels: string[]) {
    if (!ws.userId) {
      this.sendError(ws, 'Authentication required');
      return;
    }

    this.sendMessage(ws, {
      type: 'unsubscription_success',
      data: { channels }
    });
  }

  private removeClient(ws: AuthenticatedWebSocket) {
    if (ws.userId && this.clients.has(ws.userId)) {
      const userClients = this.clients.get(ws.userId)!;
      userClients.delete(ws);
      
      if (userClients.size === 0) {
        this.clients.delete(ws.userId);
      }
    }
  }

  private sendMessage(ws: WebSocket, message: WebSocketMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private sendError(ws: WebSocket, error: string) {
    this.sendMessage(ws, { type: 'error', error });
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws: AuthenticatedWebSocket) => {
        if (!ws.isAlive) {
          console.log('Terminating dead WebSocket connection');
          return ws.terminate();
        }
        
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000); // 30 seconds
  }

  // Public methods for broadcasting events
  public broadcastToUser(userId: string, message: WebSocketMessage) {
    const userClients = this.clients.get(userId);
    if (userClients) {
      userClients.forEach(ws => {
        this.sendMessage(ws, message);
      });
    }
  }

  public broadcastToAll(message: WebSocketMessage) {
    this.clients.forEach(userClients => {
      userClients.forEach(ws => {
        this.sendMessage(ws, message);
      });
    });
  }

  public broadcastTransactionUpdate(userId: string, transaction: any) {
    this.broadcastToUser(userId, {
      type: 'transaction_update',
      data: { transaction }
    });
  }

  public broadcastStakeUpdate(userId: string, stake: any) {
    this.broadcastToUser(userId, {
      type: 'stake_update',
      data: { stake }
    });
  }

  public broadcastEventUpdate(userId: string, event: any) {
    this.broadcastToUser(userId, {
      type: 'blockchain_event',
      data: { event }
    });
  }

  public getConnectedUsers(): string[] {
    return Array.from(this.clients.keys());
  }

  public getConnectionCount(): number {
    let count = 0;
    this.clients.forEach(userClients => {
      count += userClients.size;
    });
    return count;
  }

  public close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.wss.clients.forEach(ws => {
      ws.terminate();
    });
    
    this.clients.clear();
  }
}