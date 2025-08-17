"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatTokenAmount = formatTokenAmount;
exports.parseTokenAmount = parseTokenAmount;
exports.formatAddress = formatAddress;
exports.formatTransactionHash = formatTransactionHash;
exports.formatTimestamp = formatTimestamp;
exports.formatDuration = formatDuration;
exports.formatPercentage = formatPercentage;
exports.formatNumber = formatNumber;
exports.formatFileSize = formatFileSize;
exports.capitalize = capitalize;
exports.camelToTitle = camelToTitle;
exports.truncateText = truncateText;
exports.formatTransactionStatus = formatTransactionStatus;
exports.formatTransactionType = formatTransactionType;
exports.formatGasPrice = formatGasPrice;
exports.formatBlockNumber = formatBlockNumber;
exports.formatAPY = formatAPY;
const ethers_1 = require("ethers");
function formatTokenAmount(amount, decimals = 18) {
    try {
        const amountStr = typeof amount === 'bigint' ? amount.toString() : amount;
        return ethers_1.ethers.formatUnits(amountStr, decimals);
    }
    catch {
        return '0';
    }
}
function parseTokenAmount(amount, decimals = 18) {
    try {
        return ethers_1.ethers.parseUnits(amount, decimals);
    }
    catch {
        return BigInt(0);
    }
}
function formatAddress(address, startChars = 6, endChars = 4) {
    if (!address || address.length < startChars + endChars) {
        return address;
    }
    return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}
function formatTransactionHash(hash, startChars = 8, endChars = 6) {
    if (!hash || hash.length < startChars + endChars) {
        return hash;
    }
    return `${hash.slice(0, startChars)}...${hash.slice(-endChars)}`;
}
function formatTimestamp(timestamp) {
    try {
        const date = new Date(timestamp);
        return date.toISOString();
    }
    catch {
        return new Date().toISOString();
    }
}
function formatDuration(seconds) {
    if (seconds < 60) {
        return `${seconds}s`;
    }
    if (seconds < 3600) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }
    if (seconds < 86400) {
        const hours = Math.floor(seconds / 3600);
        const remainingMinutes = Math.floor((seconds % 3600) / 60);
        return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }
    const days = Math.floor(seconds / 86400);
    const remainingHours = Math.floor((seconds % 86400) / 3600);
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}
function formatPercentage(value, decimals = 2) {
    return `${(value * 100).toFixed(decimals)}%`;
}
function formatNumber(value, decimals) {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) {
        return '0';
    }
    const options = {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals ?? (num < 1 ? 6 : 2)
    };
    return new Intl.NumberFormat('en-US', options).format(num);
}
function formatFileSize(bytes) {
    if (bytes === 0)
        return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
function capitalize(str) {
    if (!str)
        return str;
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
function camelToTitle(str) {
    return str
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (match) => match.toUpperCase())
        .trim();
}
function truncateText(text, maxLength) {
    if (!text || text.length <= maxLength) {
        return text;
    }
    return `${text.slice(0, maxLength - 3)}...`;
}
function formatTransactionStatus(status) {
    switch (status.toUpperCase()) {
        case 'SUCCESS':
            return 'Success';
        case 'FAILED':
            return 'Failed';
        case 'PENDING':
            return 'Pending';
        default:
            return capitalize(status);
    }
}
function formatTransactionType(type) {
    switch (type.toUpperCase()) {
        case 'DEPOSIT':
            return 'Deposit';
        case 'REDEEM':
            return 'Redeem';
        case 'TRANSFER':
            return 'Transfer';
        case 'APPROVAL':
            return 'Approval';
        case 'STAKE':
            return 'Stake';
        case 'UNSTAKE':
            return 'Unstake';
        case 'REWARD_CLAIM':
            return 'Reward Claim';
        case 'FEE_COLLECTION':
            return 'Fee Collection';
        default:
            return camelToTitle(type);
    }
}
function formatGasPrice(gasPriceWei) {
    try {
        const gasPriceStr = typeof gasPriceWei === 'bigint' ? gasPriceWei.toString() : gasPriceWei;
        const gwei = ethers_1.ethers.formatUnits(gasPriceStr, 'gwei');
        return `${parseFloat(gwei).toFixed(2)} gwei`;
    }
    catch {
        return '0 gwei';
    }
}
function formatBlockNumber(blockNumber) {
    const num = typeof blockNumber === 'bigint' ? Number(blockNumber) :
        typeof blockNumber === 'string' ? parseInt(blockNumber, 10) : blockNumber;
    return formatNumber(num, 0);
}
function formatAPY(apy) {
    if (apy === 0)
        return '0%';
    if (apy < 0.01)
        return '<0.01%';
    if (apy > 1000)
        return '>1000%';
    return `${apy.toFixed(2)}%`;
}
//# sourceMappingURL=formatting.js.map