"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockchainEventListener = void 0;
const ethers_1 = require("ethers");
class BlockchainEventListener {
    constructor(prisma, wsService) {
        this.prisma = prisma;
        this.wsService = wsService;
        this.contracts = new Map();
        this.isRunning = false;
        this.lastProcessedBlock = 0;
        const rpcUrl = process.env.ETHEREUM_RPC_URL || 'http://localhost:8545';
        this.provider = new ethers_1.ethers.JsonRpcProvider(rpcUrl);
    }
    async start() {
        if (this.isRunning) {
            console.log('Event listener is already running');
            return;
        }
        try {
            console.log('Starting blockchain event listener...');
            await this.loadContracts();
            this.lastProcessedBlock = await this.getStartingBlock();
            this.isRunning = true;
            this.startProcessing();
            console.log(`Event listener started from block ${this.lastProcessedBlock}`);
        }
        catch (error) {
            console.error('Failed to start event listener:', error);
            throw error;
        }
    }
    async stop() {
        if (!this.isRunning) {
            return;
        }
        console.log('Stopping blockchain event listener...');
        this.isRunning = false;
        if (this.processingInterval) {
            clearInterval(this.processingInterval);
        }
        console.log('Event listener stopped');
    }
    async loadContracts() {
        const contractAddresses = await this.prisma.contractAddress.findMany({
            where: { isActive: true }
        });
        if (contractAddresses.length === 0) {
            console.warn('No active contract addresses found in database');
            return;
        }
        const basicERC20ABI = [
            'event Transfer(address indexed from, address indexed to, uint256 value)',
            'event Approval(address indexed owner, address indexed spender, uint256 value)'
        ];
        const vaultABI = [
            'event Deposit(address indexed user, uint256 amount, uint256 shares)',
            'event Redeem(address indexed user, uint256 shares, uint256 amount)',
            'event FeeCollected(uint256 amount)'
        ];
        const stakingABI = [
            'event Staked(address indexed user, uint256 amount, uint256 lockPeriod)',
            'event Unstaked(address indexed user, uint256 amount)',
            'event RewardsClaimed(address indexed user, uint256 amount)'
        ];
        for (const contractAddr of contractAddresses) {
            let abi = basicERC20ABI;
            switch (contractAddr.name.toLowerCase()) {
                case 'vault':
                    abi = [...basicERC20ABI, ...vaultABI];
                    break;
                case 'staking':
                case 'stakingrewards':
                    abi = [...basicERC20ABI, ...stakingABI];
                    break;
                default:
                    abi = basicERC20ABI;
            }
            try {
                const contract = new ethers_1.ethers.Contract(contractAddr.address, abi, this.provider);
                this.contracts.set(contractAddr.address.toLowerCase(), contract);
                console.log(`Loaded contract: ${contractAddr.name} at ${contractAddr.address}`);
            }
            catch (error) {
                console.error(`Failed to load contract ${contractAddr.name}:`, error);
            }
        }
    }
    async getStartingBlock() {
        const startBlock = parseInt(process.env.START_BLOCK || '0');
        const lastEvent = await this.prisma.blockchainEvent.findFirst({
            orderBy: { blockNumber: 'desc' },
            select: { blockNumber: true }
        });
        if (lastEvent) {
            return Math.max(Number(lastEvent.blockNumber), startBlock);
        }
        return startBlock;
    }
    startProcessing() {
        const intervalMs = parseInt(process.env.EVENT_PROCESSING_INTERVAL || '5000');
        this.processingInterval = setInterval(async () => {
            if (!this.isRunning) {
                return;
            }
            try {
                await this.processNewBlocks();
            }
            catch (error) {
                console.error('Error processing blocks:', error);
            }
        }, intervalMs);
    }
    async processNewBlocks() {
        try {
            const currentBlock = await this.provider.getBlockNumber();
            if (currentBlock <= this.lastProcessedBlock) {
                return;
            }
            const batchSize = parseInt(process.env.EVENT_BATCH_SIZE || '100');
            const toBlock = Math.min(currentBlock, this.lastProcessedBlock + batchSize);
            console.log(`Processing blocks ${this.lastProcessedBlock + 1} to ${toBlock}`);
            for (const [address, contract] of this.contracts) {
                await this.processContractEvents(contract, address, this.lastProcessedBlock + 1, toBlock);
            }
            this.lastProcessedBlock = toBlock;
        }
        catch (error) {
            console.error('Error in processNewBlocks:', error);
        }
    }
    async processContractEvents(contract, address, fromBlock, toBlock) {
        try {
            const filter = {
                address: address,
                fromBlock,
                toBlock
            };
            const logs = await this.provider.getLogs(filter);
            for (const log of logs) {
                await this.processLog(contract, log);
            }
        }
        catch (error) {
            console.error(`Error processing events for contract ${address}:`, error);
        }
    }
    async processLog(contract, log) {
        try {
            let parsedLog;
            try {
                parsedLog = contract.interface.parseLog({
                    topics: [...log.topics],
                    data: log.data
                });
            }
            catch (parseError) {
                return;
            }
            if (!parsedLog) {
                return;
            }
            const block = await this.provider.getBlock(log.blockNumber);
            if (!block) {
                console.error(`Block ${log.blockNumber} not found`);
                return;
            }
            const processedEvent = {
                transactionHash: log.transactionHash,
                blockNumber: log.blockNumber,
                blockHash: log.blockHash,
                logIndex: log.index,
                address: log.address.toLowerCase(),
                eventName: parsedLog.name,
                eventSignature: parsedLog.signature || '',
                data: this.serializeEventData(parsedLog.args),
                topics: [...log.topics],
                timestamp: new Date(block.timestamp * 1000)
            };
            await this.saveEvent(processedEvent);
        }
        catch (error) {
            console.error('Error processing log:', error);
        }
    }
    serializeEventData(args) {
        const result = {};
        for (let i = 0; i < args.length; i++) {
            const value = args[i];
            if (typeof value === 'bigint') {
                result[i] = value.toString();
            }
            else if (value && typeof value === 'object' && value._isBigNumber) {
                result[i] = value.toString();
            }
            else {
                result[i] = value;
            }
        }
        Object.keys(args).forEach(key => {
            if (isNaN(Number(key))) {
                const value = args[key];
                if (typeof value === 'bigint') {
                    result[key] = value.toString();
                }
                else if (value && typeof value === 'object' && value._isBigNumber) {
                    result[key] = value.toString();
                }
                else {
                    result[key] = value;
                }
            }
        });
        return result;
    }
    async saveEvent(event) {
        try {
            const existing = await this.prisma.blockchainEvent.findUnique({
                where: {
                    transactionHash_logIndex: {
                        transactionHash: event.transactionHash,
                        logIndex: event.logIndex
                    }
                }
            });
            if (existing) {
                return;
            }
            let transaction = await this.prisma.transaction.findUnique({
                where: { hash: event.transactionHash }
            });
            if (!transaction) {
                const txReceipt = await this.provider.getTransactionReceipt(event.transactionHash);
                const tx = await this.provider.getTransaction(event.transactionHash);
                if (!txReceipt || !tx) {
                    console.error(`Transaction ${event.transactionHash} not found`);
                    return;
                }
                let txType = 'OTHER';
                switch (event.eventName) {
                    case 'Transfer':
                        txType = 'TRANSFER';
                        break;
                    case 'Approval':
                        txType = 'APPROVAL';
                        break;
                    case 'Deposit':
                        txType = 'DEPOSIT';
                        break;
                    case 'Redeem':
                        txType = 'REDEEM';
                        break;
                    case 'Staked':
                        txType = 'STAKE';
                        break;
                    case 'Unstaked':
                        txType = 'UNSTAKE';
                        break;
                    case 'RewardsClaimed':
                        txType = 'REWARD_CLAIM';
                        break;
                    case 'FeeCollected':
                        txType = 'FEE_COLLECTION';
                        break;
                }
                transaction = await this.prisma.transaction.create({
                    data: {
                        hash: event.transactionHash,
                        blockNumber: BigInt(event.blockNumber),
                        blockHash: event.blockHash,
                        transactionIndex: txReceipt.index,
                        from: tx.from,
                        to: tx.to,
                        value: tx.value.toString(),
                        gasUsed: txReceipt.gasUsed.toString(),
                        gasPrice: tx.gasPrice?.toString() || '0',
                        status: txReceipt.status === 1 ? 'SUCCESS' : 'FAILED',
                        type: txType,
                        timestamp: event.timestamp
                    }
                });
            }
            const savedEvent = await this.prisma.blockchainEvent.create({
                data: {
                    transactionHash: event.transactionHash,
                    blockNumber: BigInt(event.blockNumber),
                    blockHash: event.blockHash,
                    logIndex: event.logIndex,
                    address: event.address,
                    eventName: event.eventName,
                    eventSignature: event.eventSignature,
                    data: event.data,
                    topics: [...event.topics],
                    timestamp: event.timestamp,
                    transactionId: transaction.id
                }
            });
            if (transaction.userId) {
                this.wsService.broadcastEventUpdate(transaction.userId, savedEvent);
            }
            console.log(`Saved event: ${event.eventName} in tx ${event.transactionHash}`);
        }
        catch (error) {
            console.error('Error saving event:', error);
        }
    }
}
exports.BlockchainEventListener = BlockchainEventListener;
//# sourceMappingURL=BlockchainEventListener.js.map