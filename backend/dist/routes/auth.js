"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const ethers_1 = require("ethers");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.post('/login', async (req, res, next) => {
    try {
        const { address, signature, message } = req.body;
        if (!address || !signature || !message) {
            return res.status(400).json({
                success: false,
                error: { message: 'Address, signature, and message are required' }
            });
        }
        try {
            const recoveredAddress = ethers_1.ethers.verifyMessage(message, signature);
            if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
                return res.status(401).json({
                    success: false,
                    error: { message: 'Invalid signature' }
                });
            }
        }
        catch (error) {
            return res.status(401).json({
                success: false,
                error: { message: 'Invalid signature format' }
            });
        }
        let user = await prisma.user.findUnique({
            where: { address: address.toLowerCase() }
        });
        if (!user) {
            user = await prisma.user.create({
                data: {
                    address: address.toLowerCase()
                }
            });
        }
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                error: { message: 'Account is deactivated' }
            });
        }
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            throw new Error('JWT_SECRET not configured');
        }
        const payload = {
            userId: user.id,
            address: user.address
        };
        const token = jsonwebtoken_1.default.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
        res.json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    address: user.address,
                    email: user.email,
                    username: user.username,
                    createdAt: user.createdAt
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.post('/nonce', async (req, res, next) => {
    try {
        const { address } = req.body;
        if (!address) {
            return res.status(400).json({
                success: false,
                error: { message: 'Address is required' }
            });
        }
        const nonce = Math.floor(Math.random() * 1000000);
        const timestamp = Date.now();
        const message = `Sign this message to authenticate with Tokenized Trading Account.\n\nNonce: ${nonce}\nTimestamp: ${timestamp}`;
        res.json({
            success: true,
            data: {
                message,
                nonce,
                timestamp
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.post('/refresh', async (req, res, next) => {
    try {
        const { token } = req.body;
        if (!token) {
            return res.status(400).json({
                success: false,
                error: { message: 'Token is required' }
            });
        }
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            throw new Error('JWT_SECRET not configured');
        }
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });
        }
        catch (error) {
            return res.status(401).json({
                success: false,
                error: { message: 'Invalid token' }
            });
        }
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });
        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not found or inactive' }
            });
        }
        const payload = {
            userId: user.id,
            address: user.address
        };
        const newToken = jsonwebtoken_1.default.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
        res.json({
            success: true,
            data: {
                token: newToken,
                user: {
                    id: user.id,
                    address: user.address,
                    email: user.email,
                    username: user.username,
                    createdAt: user.createdAt
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map