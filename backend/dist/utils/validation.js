"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidAddress = isValidAddress;
exports.isValidTransactionHash = isValidTransactionHash;
exports.isValidBlockHash = isValidBlockHash;
exports.isValidPositiveNumber = isValidPositiveNumber;
exports.isValidNonNegativeNumber = isValidNonNegativeNumber;
exports.isValidUUID = isValidUUID;
exports.validatePagination = validatePagination;
exports.validateDateRange = validateDateRange;
exports.validateSearchQuery = validateSearchQuery;
exports.isValidTransactionType = isValidTransactionType;
exports.isValidTransactionStatus = isValidTransactionStatus;
exports.validateSort = validateSort;
exports.isValidEmail = isValidEmail;
exports.isValidPassword = isValidPassword;
const ethers_1 = require("ethers");
function isValidAddress(address) {
    try {
        return ethers_1.ethers.isAddress(address);
    }
    catch {
        return false;
    }
}
function isValidTransactionHash(hash) {
    return /^0x[a-fA-F0-9]{64}$/.test(hash);
}
function isValidBlockHash(hash) {
    return /^0x[a-fA-F0-9]{64}$/.test(hash);
}
function isValidPositiveNumber(value) {
    const num = Number(value);
    return !isNaN(num) && num > 0 && isFinite(num);
}
function isValidNonNegativeNumber(value) {
    const num = Number(value);
    return !isNaN(num) && num >= 0 && isFinite(num);
}
function isValidUUID(uuid) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
}
function validatePagination(page, limit) {
    const pageNum = Math.max(1, parseInt(page || '1', 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit || '10', 10)));
    return { page: pageNum, limit: limitNum };
}
function validateDateRange(startDate, endDate) {
    const result = {};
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
    if (result.start && result.end && result.start > result.end) {
        throw new Error('Start date must be before end date');
    }
    return result;
}
function validateSearchQuery(query) {
    if (!query || typeof query !== 'string') {
        return undefined;
    }
    const sanitized = query.trim().replace(/[<>"'&]/g, '').substring(0, 100);
    return sanitized.length > 0 ? sanitized : undefined;
}
function isValidTransactionType(type) {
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
function isValidTransactionStatus(status) {
    const validStatuses = ['PENDING', 'SUCCESS', 'FAILED'];
    return validStatuses.includes(status);
}
function validateSort(sort, validFields = []) {
    if (!sort) {
        return { field: 'createdAt', order: 'desc' };
    }
    const [field, order] = sort.split(':');
    if (!field) {
        return { field: 'createdAt', order: 'desc' };
    }
    const validField = validFields.length > 0 ? validFields.includes(field) : true;
    if (!validField) {
        throw new Error(`Invalid sort field: ${field}`);
    }
    const sortOrder = order || 'desc';
    const validOrder = sortOrder === 'asc' || sortOrder === 'desc';
    if (!validOrder) {
        throw new Error(`Invalid sort order: ${sortOrder}. Must be 'asc' or 'desc'`);
    }
    return { field, order: sortOrder };
}
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
function isValidPassword(password) {
    const errors = [];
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
//# sourceMappingURL=validation.js.map