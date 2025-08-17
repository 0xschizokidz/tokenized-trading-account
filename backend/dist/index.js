"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const client_1 = require("@prisma/client");
const http_1 = require("http");
const ws_1 = require("ws");
dotenv_1.default.config();
const auth_1 = __importDefault(require("./routes/auth"));
const users_1 = __importDefault(require("./routes/users"));
const transactions_1 = __importDefault(require("./routes/transactions"));
const staking_1 = __importDefault(require("./routes/staking"));
const events_1 = __importDefault(require("./routes/events"));
const BlockchainEventListener_1 = require("./services/BlockchainEventListener");
const WebSocketService_1 = require("./services/WebSocketService");
const errorHandler_1 = require("./middleware/errorHandler");
const rateLimiter_1 = require("./middleware/rateLimiter");
const auth_2 = require("./middleware/auth");
const app = (0, express_1.default)();
exports.app = app;
const server = (0, http_1.createServer)(app);
const prisma = new client_1.PrismaClient();
exports.prisma = prisma;
const PORT = process.env.PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;
const NODE_ENV = process.env.NODE_ENV || 'development';
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true
}));
app.use((0, morgan_1.default)(NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use(rateLimiter_1.rateLimiter);
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: NODE_ENV,
        version: process.env.npm_package_version || '1.0.0'
    });
});
app.use('/api/auth', auth_1.default);
app.use('/api/users', auth_2.authMiddleware, users_1.default);
app.use('/api/transactions', auth_2.authMiddleware, transactions_1.default);
app.use('/api/staking', auth_2.authMiddleware, staking_1.default);
app.use('/api/events', auth_2.authMiddleware, events_1.default);
app.use(errorHandler_1.errorHandler);
const wss = new ws_1.WebSocketServer({ port: Number(WS_PORT) });
const wsService = new WebSocketService_1.WebSocketService(wss);
const eventListener = new BlockchainEventListener_1.BlockchainEventListener(prisma, wsService);
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    await eventListener.stop();
    wss.close();
    server.close(() => {
        console.log('HTTP server closed');
    });
    await prisma.$disconnect();
    process.exit(0);
});
process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully');
    await eventListener.stop();
    wss.close();
    server.close(() => {
        console.log('HTTP server closed');
    });
    await prisma.$disconnect();
    process.exit(0);
});
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 WebSocket server running on port ${WS_PORT}`);
    console.log(`🌍 Environment: ${NODE_ENV}`);
    eventListener.start().catch(console.error);
});
//# sourceMappingURL=index.js.map