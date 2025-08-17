export declare function isValidAddress(address: string): boolean;
export declare function isValidTransactionHash(hash: string): boolean;
export declare function isValidBlockHash(hash: string): boolean;
export declare function isValidPositiveNumber(value: any): boolean;
export declare function isValidNonNegativeNumber(value: any): boolean;
export declare function isValidUUID(uuid: string): boolean;
export declare function validatePagination(page?: string, limit?: string): {
    page: number;
    limit: number;
};
export declare function validateDateRange(startDate?: string, endDate?: string): {
    start?: Date;
    end?: Date;
};
export declare function validateSearchQuery(query?: string): string | undefined;
export declare function isValidTransactionType(type: string): boolean;
export declare function isValidTransactionStatus(status: string): boolean;
export declare function validateSort(sort?: string, validFields?: string[]): {
    field: string;
    order: 'asc' | 'desc';
};
export declare function isValidEmail(email: string): boolean;
export declare function isValidPassword(password: string): {
    valid: boolean;
    errors: string[];
};
//# sourceMappingURL=validation.d.ts.map