import { ethers } from 'ethers';

/**
 * Validates if a string is a valid Ethereum address
 */
export function isValidAddress(address: string): boolean {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
}

/**
 * Validates if a string is a valid transaction hash
 */
export function isValidTransactionHash(hash: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

/**
 * Validates if a string is a valid block hash
 */
export function isValidBlockHash(hash: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

/**
 * Validates if a value is a valid positive number
 */
export function isValidPositiveNumber(value: any): boolean {
  const num = Number(value);
  return !isNaN(num) && num > 0 && isFinite(num);
}

/**
 * Validates if a value is a valid non-negative number
 */
export function isValidNonNegativeNumber(value: any): boolean {
  const num = Number(value);
  return !isNaN(num) && num >= 0 && isFinite(num);
}

/**
 * Validates if a string is a valid UUID
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Validates pagination parameters
 */
export function validatePagination(page?: string, limit?: string): { page: number; limit: number } {
  const pageNum = Math.max(1, parseInt(page || '1', 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit || '10', 10)));
  
  return { page: pageNum, limit: limitNum };
}

/**
 * Validates date range parameters
 */
export function validateDateRange(startDate?: string, endDate?: string): { start?: Date; end?: Date } {
  const result: { start?: Date; end?: Date } = {};
  
  if (startDate) {
    const start = new Date(startDate);
    if (!isNaN(start.getTime())) {
      result.start = start;
    }
  }
  
  if (endDate) {
    const end = new Date(endDate);
    if (!isNaN(end.getTime())) {
      result.end = end;
    }
  }
  
  // Ensure start date is before end date
  if (result.start && result.end && result.start > result.end) {
    throw new Error('Start date must be before end date');
  }
  
  return result;
}

/**
 * Validates and sanitizes search query
 */
export function validateSearchQuery(query?: string): string | undefined {
  if (!query || typeof query !== 'string') {
    return undefined;
  }
  
  // Remove potentially dangerous characters and limit length
  const sanitized = query.trim().replace(/[<>"'&]/g, '').substring(0, 100);
  
  return sanitized.length > 0 ? sanitized : undefined;
}

/**
 * Validates transaction type
 */
export function isValidTransactionType(type: string): boolean {
  const validTypes = [
    'DEPOSIT',
    'REDEEM', 
    'TRANSFER',
    'APPROVAL',
    'STAKE',
    'UNSTAKE',
    'REWARD_CLAIM',
    'FEE_COLLECTION',
    'OTHER'
  ];
  
  return validTypes.includes(type);
}

/**
 * Validates transaction status
 */
export function isValidTransactionStatus(status: string): boolean {
  const validStatuses = ['PENDING', 'SUCCESS', 'FAILED'];
  return validStatuses.includes(status);
}

/**
 * Validates sort parameters
 */
export function validateSort(sort?: string, validFields: string[] = []): { field: string; order: 'asc' | 'desc' } {
  if (!sort) {
    return { field: 'createdAt', order: 'desc' };
  }
  
  const [field, order] = sort.split(':');
  
  if (!field) {
    return { field: 'createdAt', order: 'desc' };
  }
  
  // Validate field
  const validField = validFields.length > 0 ? validFields.includes(field) : true;
  if (!validField) {
    throw new Error(`Invalid sort field: ${field}`);
  }
  
  // Validate order
  const sortOrder = order || 'desc';
  const validOrder = sortOrder === 'asc' || sortOrder === 'desc';
  if (!validOrder) {
    throw new Error(`Invalid sort order: ${sortOrder}. Must be 'asc' or 'desc'`);
  }
  
  return { field, order: sortOrder as 'asc' | 'desc' };
}

/**
 * Validates email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates password strength
 */
export function isValidPassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}