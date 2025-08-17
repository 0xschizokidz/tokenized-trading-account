/**
 * Custom error classes for the application
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    code?: string
  ) {
    super(message);
    
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    
    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, true, code || 'VALIDATION_ERROR');
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed', code?: string) {
    super(message, 401, true, code || 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied', code?: string) {
    super(message, 403, true, code || 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found', code?: string) {
    super(message, 404, true, code || 'NOT_FOUND_ERROR');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 409, true, code || 'CONFLICT_ERROR');
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded', code?: string) {
    super(message, 429, true, code || 'RATE_LIMIT_ERROR');
  }
}

export class BlockchainError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 502, true, code || 'BLOCKCHAIN_ERROR');
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 500, true, code || 'DATABASE_ERROR');
  }
}

/**
 * Error response interface
 */
export interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    statusCode: number;
    details?: any;
    timestamp: string;
    path?: string;
  };
}

/**
 * Creates a standardized error response
 */
export function createErrorResponse(
  error: Error | AppError,
  path?: string,
  details?: any
): ErrorResponse {
  const isAppError = error instanceof AppError;
  
  return {
    success: false,
    error: {
      message: error.message,
      code: isAppError ? error.code : 'INTERNAL_ERROR',
      statusCode: isAppError ? error.statusCode : 500,
      details: process.env.NODE_ENV === 'development' ? details : undefined,
      timestamp: new Date().toISOString(),
      path
    }
  };
}

/**
 * Checks if an error is operational (expected) or programming error
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Maps Prisma errors to application errors
 */
export function mapPrismaError(error: any): AppError {
  if (error.code) {
    switch (error.code) {
      case 'P2002':
        return new ConflictError(
          `Unique constraint violation: ${error.meta?.target?.join(', ') || 'unknown field'}`,
          'UNIQUE_CONSTRAINT_VIOLATION'
        );
      case 'P2025':
        return new NotFoundError(
          'Record not found',
          'RECORD_NOT_FOUND'
        );
      case 'P2003':
        return new ValidationError(
          'Foreign key constraint violation',
          'FOREIGN_KEY_VIOLATION'
        );
      case 'P2004':
        return new ValidationError(
          'Constraint violation',
          'CONSTRAINT_VIOLATION'
        );
      case 'P1001':
        return new DatabaseError(
          'Database connection failed',
          'CONNECTION_ERROR'
        );
      case 'P1002':
        return new DatabaseError(
          'Database connection timeout',
          'CONNECTION_TIMEOUT'
        );
      default:
        return new DatabaseError(
          `Database error: ${error.message}`,
          error.code
        );
    }
  }
  
  return new DatabaseError(
    error.message || 'Unknown database error',
    'UNKNOWN_DATABASE_ERROR'
  );
}

/**
 * Maps JWT errors to application errors
 */
export function mapJWTError(error: any): AppError {
  switch (error.name) {
    case 'TokenExpiredError':
      return new AuthenticationError(
        'Token has expired',
        'TOKEN_EXPIRED'
      );
    case 'JsonWebTokenError':
      return new AuthenticationError(
        'Invalid token',
        'INVALID_TOKEN'
      );
    case 'NotBeforeError':
      return new AuthenticationError(
        'Token not active yet',
        'TOKEN_NOT_ACTIVE'
      );
    default:
      return new AuthenticationError(
        'Token validation failed',
        'TOKEN_VALIDATION_ERROR'
      );
  }
}

/**
 * Maps ethers.js errors to application errors
 */
export function mapEthersError(error: any): AppError {
  if (error.code) {
    switch (error.code) {
      case 'NETWORK_ERROR':
        return new BlockchainError(
          'Network connection failed',
          'NETWORK_ERROR'
        );
      case 'TIMEOUT':
        return new BlockchainError(
          'Request timeout',
          'REQUEST_TIMEOUT'
        );
      case 'INVALID_ARGUMENT':
        return new ValidationError(
          `Invalid argument: ${error.argument}`,
          'INVALID_ARGUMENT'
        );
      case 'CALL_EXCEPTION':
        return new BlockchainError(
          'Smart contract call failed',
          'CALL_EXCEPTION'
        );
      case 'INSUFFICIENT_FUNDS':
        return new ValidationError(
          'Insufficient funds',
          'INSUFFICIENT_FUNDS'
        );
      default:
        return new BlockchainError(
          `Blockchain error: ${error.message}`,
          error.code
        );
    }
  }
  
  return new BlockchainError(
    error.message || 'Unknown blockchain error',
    'UNKNOWN_BLOCKCHAIN_ERROR'
  );
}

/**
 * Logs error with appropriate level
 */
export function logError(error: Error, context?: string): void {
  const timestamp = new Date().toISOString();
  const contextStr = context ? ` [${context}]` : '';
  
  if (error instanceof AppError && error.statusCode < 500) {
    // Client errors (4xx) - log as warning
    console.warn(`${timestamp}${contextStr} Client Error:`, {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  } else {
    // Server errors (5xx) - log as error
    console.error(`${timestamp}${contextStr} Server Error:`, {
      message: error.message,
      code: error instanceof AppError ? error.code : 'UNKNOWN_ERROR',
      statusCode: error instanceof AppError ? error.statusCode : 500,
      stack: error.stack
    });
  }
}

/**
 * Async error handler wrapper
 */
export function asyncHandler<T extends any[], R>(
  fn: (...args: T) => Promise<R>
): (...args: T) => Promise<R> {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args);
    } catch (error) {
      throw error;
    }
  };
}