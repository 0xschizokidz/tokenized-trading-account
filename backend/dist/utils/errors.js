"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseError = exports.BlockchainError = exports.RateLimitError = exports.ConflictError = exports.NotFoundError = exports.AuthorizationError = exports.AuthenticationError = exports.ValidationError = exports.AppError = void 0;
exports.createErrorResponse = createErrorResponse;
exports.isOperationalError = isOperationalError;
exports.mapPrismaError = mapPrismaError;
exports.mapJWTError = mapJWTError;
exports.mapEthersError = mapEthersError;
exports.logError = logError;
exports.asyncHandler = asyncHandler;
class AppError extends Error {
    constructor(message, statusCode = 500, isOperational = true, code) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.code = code;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message, code) {
        super(message, 400, true, code || 'VALIDATION_ERROR');
    }
}
exports.ValidationError = ValidationError;
class AuthenticationError extends AppError {
    constructor(message = 'Authentication failed', code) {
        super(message, 401, true, code || 'AUTHENTICATION_ERROR');
    }
}
exports.AuthenticationError = AuthenticationError;
class AuthorizationError extends AppError {
    constructor(message = 'Access denied', code) {
        super(message, 403, true, code || 'AUTHORIZATION_ERROR');
    }
}
exports.AuthorizationError = AuthorizationError;
class NotFoundError extends AppError {
    constructor(message = 'Resource not found', code) {
        super(message, 404, true, code || 'NOT_FOUND_ERROR');
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends AppError {
    constructor(message, code) {
        super(message, 409, true, code || 'CONFLICT_ERROR');
    }
}
exports.ConflictError = ConflictError;
class RateLimitError extends AppError {
    constructor(message = 'Rate limit exceeded', code) {
        super(message, 429, true, code || 'RATE_LIMIT_ERROR');
    }
}
exports.RateLimitError = RateLimitError;
class BlockchainError extends AppError {
    constructor(message, code) {
        super(message, 502, true, code || 'BLOCKCHAIN_ERROR');
    }
}
exports.BlockchainError = BlockchainError;
class DatabaseError extends AppError {
    constructor(message, code) {
        super(message, 500, true, code || 'DATABASE_ERROR');
    }
}
exports.DatabaseError = DatabaseError;
function createErrorResponse(error, path, details) {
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
function isOperationalError(error) {
    if (error instanceof AppError) {
        return error.isOperational;
    }
    return false;
}
function mapPrismaError(error) {
    if (error.code) {
        switch (error.code) {
            case 'P2002':
                return new ConflictError(`Unique constraint violation: ${error.meta?.target?.join(', ') || 'unknown field'}`, 'UNIQUE_CONSTRAINT_VIOLATION');
            case 'P2025':
                return new NotFoundError('Record not found', 'RECORD_NOT_FOUND');
            case 'P2003':
                return new ValidationError('Foreign key constraint violation', 'FOREIGN_KEY_VIOLATION');
            case 'P2004':
                return new ValidationError('Constraint violation', 'CONSTRAINT_VIOLATION');
            case 'P1001':
                return new DatabaseError('Database connection failed', 'CONNECTION_ERROR');
            case 'P1002':
                return new DatabaseError('Database connection timeout', 'CONNECTION_TIMEOUT');
            default:
                return new DatabaseError(`Database error: ${error.message}`, error.code);
        }
    }
    return new DatabaseError(error.message || 'Unknown database error', 'UNKNOWN_DATABASE_ERROR');
}
function mapJWTError(error) {
    switch (error.name) {
        case 'TokenExpiredError':
            return new AuthenticationError('Token has expired', 'TOKEN_EXPIRED');
        case 'JsonWebTokenError':
            return new AuthenticationError('Invalid token', 'INVALID_TOKEN');
        case 'NotBeforeError':
            return new AuthenticationError('Token not active yet', 'TOKEN_NOT_ACTIVE');
        default:
            return new AuthenticationError('Token validation failed', 'TOKEN_VALIDATION_ERROR');
    }
}
function mapEthersError(error) {
    if (error.code) {
        switch (error.code) {
            case 'NETWORK_ERROR':
                return new BlockchainError('Network connection failed', 'NETWORK_ERROR');
            case 'TIMEOUT':
                return new BlockchainError('Request timeout', 'REQUEST_TIMEOUT');
            case 'INVALID_ARGUMENT':
                return new ValidationError(`Invalid argument: ${error.argument}`, 'INVALID_ARGUMENT');
            case 'CALL_EXCEPTION':
                return new BlockchainError('Smart contract call failed', 'CALL_EXCEPTION');
            case 'INSUFFICIENT_FUNDS':
                return new ValidationError('Insufficient funds', 'INSUFFICIENT_FUNDS');
            default:
                return new BlockchainError(`Blockchain error: ${error.message}`, error.code);
        }
    }
    return new BlockchainError(error.message || 'Unknown blockchain error', 'UNKNOWN_BLOCKCHAIN_ERROR');
}
function logError(error, context) {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` [${context}]` : '';
    if (error instanceof AppError && error.statusCode < 500) {
        console.warn(`${timestamp}${contextStr} Client Error:`, {
            message: error.message,
            code: error.code,
            statusCode: error.statusCode,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
    else {
        console.error(`${timestamp}${contextStr} Server Error:`, {
            message: error.message,
            code: error instanceof AppError ? error.code : 'UNKNOWN_ERROR',
            statusCode: error instanceof AppError ? error.statusCode : 500,
            stack: error.stack
        });
    }
}
function asyncHandler(fn) {
    return async (...args) => {
        try {
            return await fn(...args);
        }
        catch (error) {
            throw error;
        }
    };
}
//# sourceMappingURL=errors.js.map