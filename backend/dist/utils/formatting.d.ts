export declare function formatTokenAmount(amount: string | bigint, decimals?: number): string;
export declare function parseTokenAmount(amount: string, decimals?: number): bigint;
export declare function formatAddress(address: string, startChars?: number, endChars?: number): string;
export declare function formatTransactionHash(hash: string, startChars?: number, endChars?: number): string;
export declare function formatTimestamp(timestamp: Date | string | number): string;
export declare function formatDuration(seconds: number): string;
export declare function formatPercentage(value: number, decimals?: number): string;
export declare function formatNumber(value: number | string, decimals?: number): string;
export declare function formatFileSize(bytes: number): string;
export declare function capitalize(str: string): string;
export declare function camelToTitle(str: string): string;
export declare function truncateText(text: string, maxLength: number): string;
export declare function formatTransactionStatus(status: string): string;
export declare function formatTransactionType(type: string): string;
export declare function formatGasPrice(gasPriceWei: string | bigint): string;
export declare function formatBlockNumber(blockNumber: number | string | bigint): string;
export declare function formatAPY(apy: number): string;
//# sourceMappingURL=formatting.d.ts.map