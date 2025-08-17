import { PrismaClient } from '@prisma/client';
declare class DatabaseService {
    private static instance;
    private prisma;
    private constructor();
    static getInstance(): DatabaseService;
    getClient(): PrismaClient;
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    healthCheck(): Promise<boolean>;
    runMigrations(): Promise<void>;
}
export default DatabaseService;
export { DatabaseService };
//# sourceMappingURL=DatabaseService.d.ts.map