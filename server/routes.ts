import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

const registerSchema = z.object({
  walletAddress: z.string().min(42).max(42),
  referralCode: z.string().min(1),
  name: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
});

const updateProfileSchema = z.object({
  name: z.string().optional(),
  email: z.string().email().optional(),
  countryCode: z.string().optional(),
  mobileNumber: z.string().optional(),
});

const activateSchema = z.object({
  level: z.number().min(1).max(5),
});

const investSchema = z.object({
  poolId: z.number(),
  amount: z.number().min(10),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Helper to get current user (for demo, we use a fixed demo wallet or first wallet in storage)
  const getCurrentUserId = async (): Promise<string | null> => {
    // In a real app, this would use session/JWT
    const demoUser = await storage.getUserByWallet("0xdemo123456789abcdef123456789abcdef1234");
    return demoUser?.id || null;
  };

  // User Registration
  app.post("/api/users/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      
      // Check if wallet already registered
      const existing = await storage.getUserByWallet(data.walletAddress);
      if (existing) {
        return res.status(400).json({ message: "Wallet already registered" });
      }

      // Find referrer
      let referrer: string | undefined;
      let referrerType = "None";
      let isRootLeader = false;

      if (data.referralCode.toUpperCase() === "SPEEDTRACK") {
        // Admin referral - becomes root leader
        const admin = await storage.getUserByWallet("0x1234567890abcdef1234567890abcdef12345678");
        if (admin) {
          referrer = admin.walletAddress;
          referrerType = "Admin";
          isRootLeader = true;
        }
      } else {
        // Find user by referral code
        const referrerUser = await storage.getUserByReferralCode(data.referralCode);
        if (referrerUser) {
          referrer = referrerUser.walletAddress;
          referrerType = "Leader";
        } else {
          return res.status(400).json({ message: "Invalid referral code" });
        }
      }

      const user = await storage.createUser({
        walletAddress: data.walletAddress,
        name: data.name || "",
        email: data.email || "",
        referrer,
        referrerType,
        isRootLeader,
      });

      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Get current user
  app.get("/api/users/me", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Update profile
  app.patch("/api/users/me", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const data = updateProfileSchema.parse(req.body);
      const user = await storage.updateUser(userId, data);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Get user stats
  app.get("/api/users/me/stats", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Failed to get stats" });
    }
  });

  // Activate user
  app.post("/api/users/activate", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const data = activateSchema.parse(req.body);
      const user = await storage.activateUser(userId, data.level);
      
      if (!user) {
        return res.status(400).json({ message: "Activation failed" });
      }

      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Activation error:", error);
      res.status(500).json({ message: "Activation failed" });
    }
  });

  // Get active pools
  app.get("/api/pools/active", async (req, res) => {
    try {
      const pools = await storage.getActivePools();
      res.json(pools);
    } catch (error) {
      console.error("Get pools error:", error);
      res.status(500).json({ message: "Failed to get pools" });
    }
  });

  // Get pool by ID
  app.get("/api/pools/:id", async (req, res) => {
    try {
      const poolId = parseInt(req.params.id);
      const pool = await storage.getPool(poolId);
      
      if (!pool) {
        return res.status(404).json({ message: "Pool not found" });
      }

      res.json({
        id: pool.id,
        size: pool.size,
        filled: pool.currentFilled || 0,
        isGlobal: pool.isGlobal || false,
        owner: pool.owner || undefined,
        progress: ((pool.currentFilled || 0) / pool.size) * 100,
      });
    } catch (error) {
      console.error("Get pool error:", error);
      res.status(500).json({ message: "Failed to get pool" });
    }
  });

  // Invest in pool
  app.post("/api/investments", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user?.isActivated) {
        return res.status(400).json({ message: "Account not activated" });
      }

      const data = investSchema.parse(req.body);
      
      // Check max investment limit
      const maxInvestments = [500, 1000, 2000, 5000, 10000];
      const maxAmount = maxInvestments[(user.activationLevel || 1) - 1];
      if (data.amount > maxAmount) {
        return res.status(400).json({ 
          message: `Maximum investment for level ${user.activationLevel} is $${maxAmount}` 
        });
      }

      const investment = await storage.investInPool(data.poolId, userId, data.amount);
      res.status(201).json(investment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Investment error:", error);
      res.status(500).json({ message: "Investment failed" });
    }
  });

  // Get user investments
  app.get("/api/investments/me", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const investments = await storage.getUserInvestments(userId);
      res.json(investments);
    } catch (error) {
      console.error("Get investments error:", error);
      res.status(500).json({ message: "Failed to get investments" });
    }
  });

  // Get all transactions
  app.get("/api/transactions", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const filter = req.query.filter as string;
      let transactions = await storage.getTransactions(userId);
      
      if (filter === "recent") {
        transactions = transactions.slice(0, 10);
      }

      res.json(transactions);
    } catch (error) {
      console.error("Get transactions error:", error);
      res.status(500).json({ message: "Failed to get transactions" });
    }
  });

  // Get direct referrals
  app.get("/api/referrals/direct", async (req, res) => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const referrals = await storage.getDirectReferrals(userId);
      res.json(referrals);
    } catch (error) {
      console.error("Get referrals error:", error);
      res.status(500).json({ message: "Failed to get referrals" });
    }
  });

  return httpServer;
}
