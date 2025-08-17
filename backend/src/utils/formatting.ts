import { ethers } from 'ethers';

/**
 * Formats a BigInt or string to a human-readable token amount
 */
export function formatTokenAmount(amount: string | bigint, decimals: number = 18): string {
  try {
    const amountStr = typeof amount === 'bigint' ? amount.toString() : amount;
    return ethers.formatUnits(amountStr, decimals);
  } catch {
    return '0';
  }
}

/**
 * Parses a human-readable token amount to wei (BigInt)
 */
export function parseTokenAmount(amount: string, decimals: number = 18): bigint {
  try {
    return ethers.parseUnits(amount, decimals);
  } catch {
    return BigInt(0);
  }
}

/**
 * Formats an Ethereum address for display (shortened)
 */
export function formatAddress(address: string, startChars: number = 6, endChars: number = 4): string {
  if (!address || address.length < startChars + endChars) {
    return address;
  }
  
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Formats a transaction hash for display (shortened)
 */
export function formatTransactionHash(hash: string, startChars: number = 8, endChars: number = 6): string {
  if (!hash || hash.length < startChars + endChars) {
    return hash;
  }
  
  return `${hash.slice(0, startChars)}...${hash.slice(-endChars)}`;
}

/**
 * Formats a timestamp to ISO string
 */
export function formatTimestamp(timestamp: Date | string | number): string {
  try {
    const date = new Date(timestamp);
    return date.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Formats a duration in seconds to human-readable format
 */
export function formatDuration(seconds: number): string {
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

/**
 * Formats a percentage value
 */
export function formatPercentage(value: number, decimals: number = 2): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Formats a number with thousand separators
 */
export function formatNumber(value: number | string, decimals?: number): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) {
    return '0';
  }
  
  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals ?? (num < 1 ? 6 : 2)
  };
  
  return new Intl.NumberFormat('en-US', options).format(num);
}

/**
 * Formats file size in bytes to human-readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Capitalizes the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Converts camelCase to Title Case
 */
export function camelToTitle(str: string): string {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (match) => match.toUpperCase())
    .trim();
}

/**
 * Truncates text to specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) {
    return text;
  }
  
  return `${text.slice(0, maxLength - 3)}...`;
}

/**
 * Formats transaction status for display
 */
export function formatTransactionStatus(status: string): string {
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

/**
 * Formats transaction type for display
 */
export function formatTransactionType(type: string): string {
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

/**
 * Formats gas price from wei to gwei
 */
export function formatGasPrice(gasPriceWei: string | bigint): string {
  try {
    const gasPriceStr = typeof gasPriceWei === 'bigint' ? gasPriceWei.toString() : gasPriceWei;
    const gwei = ethers.formatUnits(gasPriceStr, 'gwei');
    return `${parseFloat(gwei).toFixed(2)} gwei`;
  } catch {
    return '0 gwei';
  }
}

/**
 * Formats block number with thousand separators
 */
export function formatBlockNumber(blockNumber: number | string | bigint): string {
  const num = typeof blockNumber === 'bigint' ? Number(blockNumber) : 
              typeof blockNumber === 'string' ? parseInt(blockNumber, 10) : blockNumber;
  
  return formatNumber(num, 0);
}

/**
 * Formats APY (Annual Percentage Yield)
 */
export function formatAPY(apy: number): string {
  if (apy === 0) return '0%';
  if (apy < 0.01) return '<0.01%';
  if (apy > 1000) return '>1000%';
  
  return `${apy.toFixed(2)}%`;
}