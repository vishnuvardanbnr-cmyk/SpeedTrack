import type {
  User,
  InsertUser,
  Pool,
  InsertPool,
  Investment,
  InsertInvestment,
  Transaction,
  InsertTransaction,
  DashboardStats,
  PoolInfo,
} from "@shared/schema";
import { ACTIVATION_FEES, INITIAL_GLOBAL_POOL_SIZE, DAILY_ROI_PCT } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByWallet(walletAddress: string): Promise<User | undefined>;
  getUserByReferralCode(code: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  activateUser(id: string, level: number): Promise<User | undefined>;
  
  // Pools
  getPool(id: number): Promise<Pool | undefined>;
  getActivePools(): Promise<PoolInfo[]>;
  createPool(pool: InsertPool): Promise<Pool>;
  investInPool(poolId: number, userId: string, amount: number): Promise<Investment>;
  
  // Investments
  getUserInvestments(userId: string): Promise<Investment[]>;
  
  // Transactions
  getTransactions(userId: string): Promise<Transaction[]>;
  getRecentTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  createTransaction(tx: InsertTransaction & { userId: string }): Promise<Transaction>;
  
  // Referrals
  getDirectReferrals(userId: string): Promise<User[]>;
  
  // Stats
  getUserStats(userId: string): Promise<DashboardStats>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private pools: Map<number, Pool>;
  private investments: Map<string, Investment>;
  private transactions: Map<string, Transaction>;
  private nextPoolId: number;
  private nextReferralCode: number;

  constructor() {
    this.users = new Map();
    this.pools = new Map();
    this.investments = new Map();
    this.transactions = new Map();
    this.nextPoolId = 1;
    this.nextReferralCode = 700001;

    // Create initial global pool
    const globalPool: Pool = {
      id: 0,
      size: INITIAL_GLOBAL_POOL_SIZE,
      currentFilled: 0,
      isGlobal: true,
      owner: null,
      status: "active",
    };
    this.pools.set(0, globalPool);

    // Create demo admin user
    const adminId = randomUUID();
    const adminUser: User = {
      id: adminId,
      walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
      name: "Admin",
      email: "admin@speedtrack.io",
      countryCode: "",
      mobileNumber: "",
      activationLevel: 5,
      referrer: null,
      referrerType: "Admin",
      isRootLeader: true,
      investedAmount: 0,
      capitalReturned: 0,
      virtualROIBalance: 0,
      totalROIDistributed: 0,
      rewardPoints: 0,
      eligibleForGlobal: true,
      isActivated: true,
      profileCompleted: true,
      referralCode: "SPEEDTRACK",
      createdAt: new Date(),
    };
    this.users.set(adminId, adminUser);

    // Create some demo data
    this.createDemoData();
  }

  private createDemoData() {
    // Create demo user
    const demoId = randomUUID();
    const demoUser: User = {
      id: demoId,
      walletAddress: "0xdemo123456789abcdef123456789abcdef1234",
      name: "Demo User",
      email: "demo@example.com",
      countryCode: "+1",
      mobileNumber: "5551234567",
      activationLevel: 3,
      referrer: "0x1234567890abcdef1234567890abcdef12345678",
      referrerType: "Admin",
      isRootLeader: false,
      investedAmount: 500,
      capitalReturned: 166.65,
      virtualROIBalance: 15.5,
      totalROIDistributed: 45.5,
      rewardPoints: 125,
      eligibleForGlobal: true,
      isActivated: true,
      profileCompleted: true,
      referralCode: "700001",
      createdAt: new Date(),
    };
    this.users.set(demoId, demoUser);

    // Create some personal pools
    const personalPool1: Pool = {
      id: 1,
      size: 30,
      currentFilled: 18,
      isGlobal: false,
      owner: demoUser.walletAddress,
      status: "active",
    };
    this.pools.set(1, personalPool1);

    const personalPool2: Pool = {
      id: 2,
      size: 90,
      currentFilled: 45,
      isGlobal: true,
      owner: null,
      status: "active",
    };
    this.pools.set(2, personalPool2);

    // Create demo investments
    const investment1: Investment = {
      id: randomUUID(),
      userId: demoId,
      poolId: 0,
      amount: 200,
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    };
    this.investments.set(investment1.id, investment1);

    const investment2: Investment = {
      id: randomUUID(),
      userId: demoId,
      poolId: 1,
      amount: 300,
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    };
    this.investments.set(investment2.id, investment2);

    // Create demo transactions
    const txData = [
      { amount: 30, txType: "Activation", level: 3 },
      { amount: 200, txType: "Investment", poolIndex: 0 },
      { amount: 300, txType: "Investment", poolIndex: 1 },
      { amount: 66.66, txType: "Refund", poolIndex: 0 },
      { amount: 24.0, txType: "LevelIncome", level: 1 },
      { amount: 12.0, txType: "LevelIncome", level: 2 },
      { amount: 15.5, txType: "ROIClaim" },
    ];

    txData.forEach((tx, idx) => {
      const transaction: Transaction = {
        id: randomUUID(),
        userId: demoId,
        amount: tx.amount,
        txType: tx.txType,
        poolIndex: tx.poolIndex || null,
        level: tx.level || null,
        timestamp: new Date(Date.now() - (7 - idx) * 24 * 60 * 60 * 1000),
      };
      this.transactions.set(transaction.id, transaction);
    });

    // Create referral users
    for (let i = 0; i < 5; i++) {
      const refId = randomUUID();
      const refUser: User = {
        id: refId,
        walletAddress: `0xref${i}${randomUUID().replace(/-/g, "").slice(0, 36)}`,
        name: `Referral User ${i + 1}`,
        email: `ref${i + 1}@example.com`,
        countryCode: "",
        mobileNumber: "",
        activationLevel: Math.floor(Math.random() * 3) + 1,
        referrer: demoUser.walletAddress,
        referrerType: "Leader",
        isRootLeader: false,
        investedAmount: Math.floor(Math.random() * 500),
        capitalReturned: 0,
        virtualROIBalance: 0,
        totalROIDistributed: 0,
        rewardPoints: Math.floor(Math.random() * 50),
        eligibleForGlobal: false,
        isActivated: i < 4,
        profileCompleted: i < 3,
        referralCode: `70000${i + 2}`,
        createdAt: new Date(Date.now() - (10 - i) * 24 * 60 * 60 * 1000),
      };
      this.users.set(refId, refUser);
    }

    this.nextPoolId = 3;
    this.nextReferralCode = 700007;
  }

  private generateReferralCode(): string {
    return String(this.nextReferralCode++);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByWallet(walletAddress: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.walletAddress.toLowerCase() === walletAddress.toLowerCase()
    );
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.referralCode === code
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const referralCode = this.generateReferralCode();
    
    const user: User = {
      id,
      walletAddress: insertUser.walletAddress,
      name: insertUser.name || "",
      email: insertUser.email || "",
      countryCode: insertUser.countryCode || "",
      mobileNumber: insertUser.mobileNumber || "",
      activationLevel: 0,
      referrer: insertUser.referrer || null,
      referrerType: insertUser.referrerType || "None",
      isRootLeader: insertUser.isRootLeader || false,
      investedAmount: 0,
      capitalReturned: 0,
      virtualROIBalance: 0,
      totalROIDistributed: 0,
      rewardPoints: 0,
      eligibleForGlobal: false,
      isActivated: false,
      profileCompleted: !!(insertUser.name && insertUser.email),
      referralCode,
      createdAt: new Date(),
    };
    
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updated = { ...user, ...updates };
    
    // Check if profile is now complete
    if (updated.name && updated.email) {
      updated.profileCompleted = true;
    }
    
    this.users.set(id, updated);
    return updated;
  }

  async activateUser(id: string, level: number): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    if (level < 1 || level > 5) return undefined;
    if (level <= (user.activationLevel || 0)) return undefined;

    const fee = ACTIVATION_FEES[level - 1];
    
    // Create activation transaction
    await this.createTransaction({
      userId: id,
      amount: fee,
      txType: "Activation",
      level,
    });

    const updated: User = {
      ...user,
      activationLevel: level,
      isActivated: true,
    };
    
    this.users.set(id, updated);
    return updated;
  }

  async getPool(id: number): Promise<Pool | undefined> {
    return this.pools.get(id);
  }

  async getActivePools(): Promise<PoolInfo[]> {
    return Array.from(this.pools.values())
      .filter((pool) => pool.status === "active")
      .map((pool) => ({
        id: pool.id,
        size: pool.size,
        filled: pool.currentFilled || 0,
        isGlobal: pool.isGlobal || false,
        owner: pool.owner || undefined,
        progress: ((pool.currentFilled || 0) / pool.size) * 100,
      }));
  }

  async createPool(insertPool: InsertPool): Promise<Pool> {
    const pool: Pool = {
      id: insertPool.id ?? this.nextPoolId++,
      size: insertPool.size,
      currentFilled: 0,
      isGlobal: insertPool.isGlobal || false,
      owner: insertPool.owner || null,
      status: "active",
    };
    
    this.pools.set(pool.id, pool);
    return pool;
  }

  async investInPool(poolId: number, userId: string, amount: number): Promise<Investment> {
    const pool = this.pools.get(poolId);
    if (!pool) throw new Error("Pool not found");
    
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");

    // Update pool
    pool.currentFilled = (pool.currentFilled || 0) + amount;
    if (pool.currentFilled >= pool.size) {
      pool.status = "filled";
    }
    this.pools.set(poolId, pool);

    // Update user
    user.investedAmount = (user.investedAmount || 0) + amount;
    user.rewardPoints = (user.rewardPoints || 0) + (amount * 0.05);
    this.users.set(userId, user);

    // Create investment record
    const investment: Investment = {
      id: randomUUID(),
      userId,
      poolId,
      amount,
      timestamp: new Date(),
    };
    this.investments.set(investment.id, investment);

    // Create transaction
    await this.createTransaction({
      userId,
      amount,
      txType: "Investment",
      poolIndex: poolId,
    });

    return investment;
  }

  async getUserInvestments(userId: string): Promise<Investment[]> {
    return Array.from(this.investments.values())
      .filter((inv) => inv.userId === userId)
      .sort((a, b) => {
        const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return timeB - timeA;
      });
  }

  async getTransactions(userId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter((tx) => tx.userId === userId)
      .sort((a, b) => {
        const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return timeB - timeA;
      });
  }

  async getRecentTransactions(userId: string, limit: number = 10): Promise<Transaction[]> {
    const txs = await this.getTransactions(userId);
    return txs.slice(0, limit);
  }

  async createTransaction(data: InsertTransaction & { userId: string }): Promise<Transaction> {
    const transaction: Transaction = {
      id: randomUUID(),
      userId: data.userId,
      amount: data.amount,
      txType: data.txType,
      poolIndex: data.poolIndex || null,
      level: data.level || null,
      timestamp: new Date(),
    };
    
    this.transactions.set(transaction.id, transaction);
    return transaction;
  }

  async getDirectReferrals(userId: string): Promise<User[]> {
    const user = this.users.get(userId);
    if (!user) return [];

    return Array.from(this.users.values())
      .filter((u) => u.referrer === user.walletAddress)
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }

  async getUserStats(userId: string): Promise<DashboardStats> {
    const user = this.users.get(userId);
    if (!user) {
      return {
        totalInvested: 0,
        roiBalance: 0,
        totalReferrals: 0,
        rewardPoints: 0,
        activationLevel: 0,
        levelIncome: Array(10).fill(0),
        teamSize: 0,
      };
    }

    const referrals = await this.getDirectReferrals(userId);
    
    // Calculate level income from transactions
    const transactions = await this.getTransactions(userId);
    const levelIncome = Array(10).fill(0);
    transactions
      .filter((tx) => tx.txType === "LevelIncome" && tx.level)
      .forEach((tx) => {
        if (tx.level && tx.level >= 1 && tx.level <= 10) {
          levelIncome[tx.level - 1] += tx.amount;
        }
      });

    // Calculate team size (direct + indirect)
    const teamSize = this.calculateTeamSize(user.walletAddress);

    return {
      totalInvested: user.investedAmount || 0,
      roiBalance: user.virtualROIBalance || 0,
      totalReferrals: referrals.length,
      rewardPoints: user.rewardPoints || 0,
      activationLevel: user.activationLevel || 0,
      levelIncome,
      teamSize,
    };
  }

  private calculateTeamSize(walletAddress: string, visited: Set<string> = new Set()): number {
    if (visited.has(walletAddress)) return 0;
    visited.add(walletAddress);

    const directReferrals = Array.from(this.users.values())
      .filter((u) => u.referrer === walletAddress);
    
    let total = directReferrals.length;
    for (const ref of directReferrals) {
      total += this.calculateTeamSize(ref.walletAddress, visited);
    }
    
    return total;
  }
}

export const storage = new MemStorage();
