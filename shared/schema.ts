import { pgTable, text, varchar, integer, boolean, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User model matching SpeedTrack contract
export const users = pgTable("users", {
  id: varchar("id", { length: 255 }).primaryKey(),
  walletAddress: varchar("wallet_address", { length: 42 }).notNull().unique(),
  name: text("name").default(""),
  email: text("email").default(""),
  countryCode: varchar("country_code", { length: 5 }).default(""),
  mobileNumber: varchar("mobile_number", { length: 20 }).default(""),
  activationLevel: integer("activation_level").default(0),
  referrer: varchar("referrer", { length: 42 }),
  referrerType: varchar("referrer_type", { length: 20 }).default("None"), // None, Admin, Leader
  isRootLeader: boolean("is_root_leader").default(false),
  investedAmount: real("invested_amount").default(0),
  capitalReturned: real("capital_returned").default(0),
  virtualROIBalance: real("virtual_roi_balance").default(0),
  totalROIDistributed: real("total_roi_distributed").default(0),
  rewardPoints: real("reward_points").default(0),
  eligibleForGlobal: boolean("eligible_for_global").default(false),
  isActivated: boolean("is_activated").default(false),
  profileCompleted: boolean("profile_completed").default(false),
  referralCode: varchar("referral_code", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Investment pools
export const pools = pgTable("pools", {
  id: integer("id").primaryKey(),
  size: real("size").notNull(),
  currentFilled: real("current_filled").default(0),
  isGlobal: boolean("is_global").default(false),
  owner: varchar("owner", { length: 42 }),
  status: varchar("status", { length: 20 }).default("active"), // active, filled, closed
});

// Investments in pools
export const investments = pgTable("investments", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  poolId: integer("pool_id").notNull(),
  amount: real("amount").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Transaction records
export const transactions = pgTable("transactions", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  amount: real("amount").notNull(),
  txType: varchar("tx_type", { length: 20 }).notNull(), // Investment, Refund, LevelIncome, ROIClaim, Activation
  poolIndex: integer("pool_index"),
  level: integer("level"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Referrals
export const referrals = pgTable("referrals", {
  id: varchar("id", { length: 255 }).primaryKey(),
  referrerId: varchar("referrer_id", { length: 255 }).notNull(),
  refereeId: varchar("referee_id", { length: 255 }).notNull(),
  level: integer("level").default(1),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Level income tracking
export const levelIncomes = pgTable("level_incomes", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  level: integer("level").notNull(),
  amount: real("amount").notNull(),
  fromUserId: varchar("from_user_id", { length: 255 }),
  timestamp: timestamp("timestamp").defaultNow(),
});

// ST Token balances
export const stTokenBalances = pgTable("st_token_balances", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  balance: real("balance").default(0),
  totalReceived: real("total_received").default(0),
  totalBurned: real("total_burned").default(0),
});

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertPoolSchema = createInsertSchema(pools);
export const insertInvestmentSchema = createInsertSchema(investments).omit({ id: true, timestamp: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, timestamp: true });
export const insertReferralSchema = createInsertSchema(referrals).omit({ id: true, timestamp: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Pool = typeof pools.$inferSelect;
export type InsertPool = z.infer<typeof insertPoolSchema>;
export type Investment = typeof investments.$inferSelect;
export type InsertInvestment = z.infer<typeof insertInvestmentSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type LevelIncome = typeof levelIncomes.$inferSelect;
export type STTokenBalance = typeof stTokenBalances.$inferSelect;

// Contract constants
export const ACTIVATION_FEES = [10, 20, 30, 50, 100];
export const MAX_INVESTMENTS = [500, 1000, 2000, 5000, 10000];
export const LEVEL_PERCENTS = [40, 20, 10, 4, 4, 4, 4, 4, 4, 6]; // percentages for levels 1-10
export const DAILY_ROI_PCT = 0.3; // 0.3% daily
export const INITIAL_POOL_SIZE = 10;
export const INITIAL_GLOBAL_POOL_SIZE = 90;
export const POOL_MULTIPLIER = 3;

// Dashboard stats type
export interface DashboardStats {
  totalInvested: number;
  roiBalance: number;
  totalReferrals: number;
  rewardPoints: number;
  activationLevel: number;
  levelIncome: number[];
  teamSize: number;
}

// Pool info type
export interface PoolInfo {
  id: number;
  size: number;
  filled: number;
  isGlobal: boolean;
  owner?: string;
  progress: number;
}
