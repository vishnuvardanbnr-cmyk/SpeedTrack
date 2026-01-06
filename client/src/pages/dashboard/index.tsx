import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/stat-card";
import { TransactionRow } from "@/components/transaction-row";
import { Link } from "wouter";
import {
  TrendingUp,
  Users,
  Gift,
  Wallet,
  ArrowRight,
  Zap,
  RefreshCw,
  Copy,
  Check,
} from "lucide-react";
import { useState } from "react";
import type { User, Transaction, PoolInfo, DashboardStats } from "@shared/schema";

export default function DashboardOverview() {
  const [copied, setCopied] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/users/me"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/users/me/stats"],
  });

  const { data: transactions, isLoading: txLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions", "recent"],
  });

  const { data: pools, isLoading: poolsLoading } = useQuery<PoolInfo[]>({
    queryKey: ["/api/pools/active"],
  });

  const copyReferralCode = () => {
    if (user?.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isLoading = userLoading || statsLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back{user?.name ? `, ${user.name}` : ""}!
          </p>
        </div>
        
        {user?.referralCode && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Your Code:</span>
            <Badge variant="outline" className="font-mono px-3 py-1">
              {user.referralCode}
            </Badge>
            <Button
              size="icon"
              variant="ghost"
              onClick={copyReferralCode}
              data-testid="button-copy-referral"
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-32" />
                </CardContent>
              </Card>
            ))}
          </>
        ) : (
          <>
            <StatCard
              title="Total Invested"
              value={stats?.totalInvested || 0}
              suffix="USDT"
              icon={Wallet}
              testId="stat-total-invested"
            />
            <StatCard
              title="ROI Balance"
              value={stats?.roiBalance?.toFixed(2) || "0.00"}
              suffix="USDT"
              icon={RefreshCw}
              trend={{ value: 0.3, isPositive: true }}
              testId="stat-roi-balance"
            />
            <StatCard
              title="Total Referrals"
              value={stats?.totalReferrals || 0}
              icon={Users}
              testId="stat-referrals"
            />
            <StatCard
              title="Reward Points"
              value={stats?.rewardPoints || 0}
              icon={Gift}
              testId="stat-reward-points"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-visible">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link href="/dashboard/invest">
              <Button className="w-full justify-between" data-testid="button-quick-invest">
                <span className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Invest Now
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            
            <Link href="/dashboard/pools">
              <Button variant="outline" className="w-full justify-between" data-testid="button-quick-pools">
                <span className="flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  View Pools
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            
            <Link href="/dashboard/referrals">
              <Button variant="outline" className="w-full justify-between" data-testid="button-quick-referrals">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  My Team
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            
            <Button
              variant="secondary"
              className="w-full justify-between"
              disabled={!stats?.roiBalance || stats.roiBalance <= 0}
              data-testid="button-claim-roi"
            >
              <span className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Claim ROI
              </span>
              <span className="font-mono">${stats?.roiBalance?.toFixed(2) || "0.00"}</span>
            </Button>
          </CardContent>
        </Card>

        <Card className="overflow-visible">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Activation Status</CardTitle>
            <Badge variant={user?.isActivated ? "default" : "secondary"}>
              {user?.isActivated ? `Level ${user.activationLevel}` : "Not Activated"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">
                  {user?.isActivated
                    ? `Level ${user.activationLevel} Active`
                    : "Activate to start investing"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {user?.isActivated
                    ? `Max investment: $${[500, 1000, 2000, 5000, 10000][(user.activationLevel || 1) - 1]?.toLocaleString()}`
                    : "Choose an activation level to unlock investment"}
                </p>
              </div>
            </div>
            
            {user?.activationLevel && user.activationLevel < 5 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Upgrade Progress</span>
                  <span>Level {user.activationLevel} / 5</span>
                </div>
                <Progress value={(user.activationLevel / 5) * 100} className="h-2" />
              </div>
            )}
            
            {(!user?.isActivated || (user.activationLevel && user.activationLevel < 5)) && (
              <Link href="/dashboard/profile">
                <Button className="w-full" data-testid="button-upgrade-level">
                  {user?.isActivated ? "Upgrade Level" : "Activate Now"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-visible">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Active Pools</CardTitle>
            <Link href="/dashboard/pools">
              <Button variant="ghost" size="sm" data-testid="link-view-all-pools">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {poolsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-2 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pools && pools.length > 0 ? (
              <div className="space-y-4">
                {pools.slice(0, 3).map((pool) => (
                  <div key={pool.id} className="space-y-2" data-testid={`pool-preview-${pool.id}`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Badge variant={pool.isGlobal ? "default" : "secondary"}>
                          {pool.isGlobal ? "Global" : "Personal"}
                        </Badge>
                        <span className="font-medium">Pool #{pool.id}</span>
                      </div>
                      <span className="text-sm text-muted-foreground font-mono">
                        ${pool.filled.toLocaleString()} / ${pool.size.toLocaleString()}
                      </span>
                    </div>
                    <Progress value={pool.progress} className="h-2" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Zap className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No active pools</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-visible">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
            <Link href="/dashboard/transactions">
              <Button variant="ghost" size="sm" data-testid="link-view-all-transactions">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))}
              </div>
            ) : transactions && transactions.length > 0 ? (
              <div className="space-y-1">
                {transactions.slice(0, 5).map((tx, idx) => (
                  <TransactionRow key={tx.id} transaction={tx} index={idx} />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <TrendingUp className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No transactions yet</p>
                <p className="text-sm">Start investing to see your activity</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
