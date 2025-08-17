import { Request } from 'express';
import { WebSocket } from 'ws';

// Base Prisma model types (will be replaced by generated types after prisma generate)
export interface User {
  id: string;
  address: string;
  nonce?: string;
  nonceExpiresAt?: Date;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  hash: string;
  blockNumber: bigint;
  blockHash: string;
  transactionIndex: number;
  from: string;
  to?: string;
  value: string;
  gasUsed: string;
  gasPrice: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  type: 'DEPOSIT' | 'REDEEM' | 'TRANSFER' | 'APPROVAL' | 'STAKE' | 'UNSTAKE' | 'REWARD_CLAIM' | 'FEE_COLLECTION' | 'OTHER';
  userId?: string;
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlockchainEvent {
  id: string;
  transactionHash: string;
  blockNumber: bigint;
  blockHash: string;
  logIndex: number;
  address: string;
  eventName: string;
  eventSignature: string;
  data: any;
  topics: string[];
  timestamp: Date;
  transactionId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Stake {
  id: string;
  userId: string;
  amount: string;
  lockPeriod: number;
  startTime: Date;
  endTime: Date;
  isActive: boolean;
  rewardsClaimed: string;
  transactionHash: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Extended Express Request with user information
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    address: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
}

/**
 * WebSocket with authentication information
 */
export interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  address?: string;
  isAlive?: boolean;
  lastPing?: Date;
}

/**
 * API Response wrapper
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
    statusCode: number;
    details?: any;
    timestamp: string;
    path?: string;
  };
  meta?: {
    pagination?: PaginationMeta;
    timestamp: string;
  };
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

/**
 * Sort parameters
 */
export interface SortParams {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * Date range filter
 */
export interface DateRangeFilter {
  start?: Date;
  end?: Date;
}

/**
 * Transaction filters
 */
export interface TransactionFilters {
  userId?: string;
  type?: string;
  status?: string;
  address?: string;
  dateRange?: DateRangeFilter;
  search?: string;
}

/**
 * Event filters
 */
export interface EventFilters {
  transactionId?: string;
  eventName?: string;
  address?: string;
  dateRange?: DateRangeFilter;
  search?: string;
}

/**
 * Stake filters
 */
export interface StakeFilters {
  userId?: string;
  isActive?: boolean;
  dateRange?: DateRangeFilter;
  search?: string;
}

/**
 * User statistics
 */
export interface UserStats {
  totalTransactions: number;
  totalVolume: string;
  totalStaked: string;
  totalRewards: string;
  activeStakes: number;
  lastActivity?: Date;
}

/**
 * Transaction summary statistics
 */
export interface TransactionSummaryStats {
  totalTransactions: number;
  totalVolume: string;
  successfulTransactions: number;
  failedTransactions: number;
  averageGasUsed: string;
  averageGasPrice: string;
  transactionsByType: Record<string, number>;
  transactionsByStatus: Record<string, number>;
  dailyVolume?: Array<{
    date: string;
    volume: string;
    count: number;
  }>;
}

/**
 * Event summary statistics
 */
export interface EventSummaryStats {
  totalEvents: number;
  eventsByName: Record<string, number>;
  eventsByContract: Record<string, number>;
  dailyEvents?: Array<{
    date: string;
    count: number;
  }>;
}

/**
 * Staking summary statistics
 */
export interface StakingSummaryStats {
  totalActiveStakes: number;
  totalStakedAmount: string;
  totalRewardsClaimed: string;
  averageLockPeriod: number;
  stakesExpiringSoon: number;
  stakingByPeriod: Record<string, number>;
}

/**
 * JWT payload
 */
export interface JWTPayload {
  userId: string;
  address: string;
  iat?: number;
  exp?: number;
}

/**
 * Authentication nonce
 */
export interface AuthNonce {
  nonce: string;
  expiresAt: Date;
}

/**
 * Login request
 */
export interface LoginRequest {
  address: string;
  signature: string;
  nonce: string;
}

/**
 * Login response
 */
export interface LoginResponse {
  user: {
    id: string;
    address: string;
    createdAt: Date;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

/**
 * Refresh token request
 */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/**
 * WebSocket message types
 */
export enum WebSocketMessageType {
  PING = 'ping',
  PONG = 'pong',
  AUTH = 'auth',
  TRANSACTION_UPDATE = 'transaction_update',
  STAKE_UPDATE = 'stake_update',
  EVENT_UPDATE = 'event_update',
  ERROR = 'error',
  SUCCESS = 'success'
}

/**
 * WebSocket message structure
 */
export interface WebSocketMessage {
  type: WebSocketMessageType;
  data?: any;
  timestamp: string;
  id?: string;
}

/**
 * WebSocket authentication message
 */
export interface WebSocketAuthMessage {
  token: string;
}

/**
 * Blockchain event data
 */
export interface BlockchainEventData {
  transactionHash: string;
  blockNumber: number;
  blockHash: string;
  logIndex: number;
  address: string;
  eventName: string;
  eventSignature: string;
  data: any;
  topics: string[];
  timestamp: Date;
}

/**
 * Contract configuration
 */
export interface ContractConfig {
  name: string;
  address: string;
  abi: any[];
  events: string[];
  isActive: boolean;
}

/**
 * Rate limit info
 */
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetTime: number;
  windowMs: number;
}

/**
 * Health check response
 */
export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: 'healthy' | 'unhealthy';
    blockchain: 'healthy' | 'unhealthy';
    websocket: 'healthy' | 'unhealthy';
  };
  version?: string;
}

/**
 * Extended User type with computed fields
 */
export interface UserWithStats extends User {
  stats?: UserStats;
  _count?: {
    transactions: number;
    stakes: number;
  };
}

/**
 * Extended Transaction type with related data
 */
export interface TransactionWithEvents extends Transaction {
  events?: BlockchainEvent[];
  user?: User;
}

/**
 * Extended Stake type with computed fields
 */
export interface StakeWithRewards extends Stake {
  currentRewards?: string;
  isExpired?: boolean;
  daysUntilUnlock?: number;
}

/**
 * Database query options
 */
export interface QueryOptions {
  pagination?: PaginationParams;
  sort?: SortParams;
  include?: Record<string, boolean | object>;
  select?: Record<string, boolean>;
}

/**
 * Environment configuration
 */
export interface EnvironmentConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  ETHEREUM_RPC_URL: string;
  CHAIN_ID: number;
}

/**
 * Service status
 */
export interface ServiceStatus {
  name: string;
  status: 'running' | 'stopped' | 'error';
  uptime?: number;
  lastError?: string;
  lastErrorTime?: Date;
}