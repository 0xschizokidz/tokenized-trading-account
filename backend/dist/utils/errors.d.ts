export declare class AppError extends Error {
    readonly statusCode: number;
    readonly isOperational: boolean;
    readonly code?: string;
    constructor(message: string, statusCode?: number, isOperational?: boolean, code?: string);
}
export declare class ValidationError extends AppError {
    constructor(message: string, code?: string);
}
export declare class AuthenticationError extends AppError {
    constructor(message?: string, code?: string);
}
export declare class AuthorizationError extends AppError {
    constructor(message?: string, code?: string);
}
export declare class NotFoundError extends AppError {
    constructor(message?: string, code?: string);
}
export declare class ConflictError extends AppError {
    constructor(message: string, code?: string);
}
export declare class RateLimitError extends AppError {
    constructor(message?: string, code?: string);
}
export declare class BlockchainError extends AppError {
    constructor(message: string, code?: string);
}
export declare class DatabaseError extends AppError {
    constructor(message: string, code?: string);
}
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
export declare function createErrorResponse(error: Error | AppError, path?: string, details?: any): ErrorResponse;
export declare function isOperationalError(error: Error): boolean;
export declare function mapPrismaError(error: any): AppError;
export declare function mapJWTError(error: any): AppError;
export declare function mapEthersError(error: any): AppError;
export declare function logError(error: Error, context?: string): void;
export declare function asyncHandler<T extends any[], R>(fn: (...args: T) => Promise<R>): (...args: T) => Promise<R>;
//# sourceMappingURL=errors.d.ts.map