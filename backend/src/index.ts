import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import transactionRoutes from './routes/transactions';
import stakingRoutes from './routes/staking';
import eventRoutes from './routes/events';

// Import services
import { BlockchainEventListener } from './services/BlockchainEventListener';
import { WebSocketService } from './services/WebSocketService';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';
import { authMiddleware } from './middleware/auth';

const app = express();
const server = createServer(app);
const prisma = new PrismaClient();

// Environment variables
const PORT = process.env.PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/transactions', authMiddleware, transactionRoutes);
app.use('/api/staking', authMiddleware, stakingRoutes);
app.use('/api/events', authMiddleware, eventRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// Initialize WebSocket server
const wss = new WebSocketServer({ port: Number(WS_PORT) });
const wsService = new WebSocketService(wss);

// Initialize blockchain event listener
const eventListener = new BlockchainEventListener(prisma, wsService);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  // Stop event listener
  await eventListener.stop();
  
  // Close WebSocket server
  wss.close();
  
  // Close HTTP server
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  // Disconnect Prisma
  await prisma.$disconnect();
  
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  
  // Stop event listener
  await eventListener.stop();
  
  // Close WebSocket server
  wss.close();
  
  // Close HTTP server
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  // Disconnect Prisma
  await prisma.$disconnect();
  
  process.exit(0);
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 WebSocket server running on port ${WS_PORT}`);
  console.log(`🌍 Environment: ${NODE_ENV}`);
  
  // Start blockchain event listener
  eventListener.start().catch(console.error);
});

export { app, prisma };