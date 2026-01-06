import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ReferralTree } from "@/components/referral-tree";
import { Users, Copy, Check, Gift, TrendingUp, Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { User, DashboardStats } from "@shared/schema";
import { LEVEL_PERCENTS } from "@shared/schema";

export default function ReferralsPage() {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const { data: user, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/users/me"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/users/me/stats"],
  });

  const { data: referrals, isLoading: referralsLoading } = useQuery<User[]>({
    queryKey: ["/api/referrals/direct"],
  });

  const copyReferralCode = () => {
    if (user?.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Referral code copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareReferralLink = () => {
    if (user?.referralCode) {
      const url = `${window.location.origin}?ref=${user.referralCode}`;
      if (navigator.share) {
        navigator.share({
          title: "Join SpeedTrack",
          text: "Join me on SpeedTrack and start earning!",
          url,
        });
      } else {
        navigator.clipboard.writeText(url);
        toast({
          title: "Link Copied!",
          description: "Referral link copied to clipboard",
        });
      }
    }
  };

  const isLoading = userLoading || statsLoading || referralsLoading;
  const levelCounts = stats?.levelIncome?.map(() => 0) || Array(10).fill(0);
  
  // Calculate total level income
  const totalLevelIncome = stats?.levelIncome?.reduce((sum, val) => sum + val, 0) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Referrals</h1>
        <p className="text-muted-foreground">
          Build your team and earn referral income
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-primary/10 flex-shrink-0">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Team</p>
                <p className="text-2xl font-bold font-mono">{stats?.teamSize || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-green-100 dark:bg-green-900/30 flex-shrink-0">
                <Gift className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Income</p>
                <p className="text-2xl font-bold font-mono">${totalLevelIncome.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-purple-100 dark:bg-purple-900/30 flex-shrink-0">
                <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Direct Referrals</p>
                <p className="text-2xl font-bold font-mono">{referrals?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-visible">
        <CardHeader>
          <CardTitle className="text-lg">Your Referral Code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {userLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : (
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 flex items-center gap-4 p-4 rounded-md bg-muted/50">
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Your Code</p>
                  <p className="text-2xl font-bold font-mono">{user?.referralCode || "Not Assigned"}</p>
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={copyReferralCode}
                  disabled={!user?.referralCode}
                  data-testid="button-copy-code"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              
              <Button
                onClick={shareReferralLink}
                disabled={!user?.referralCode}
                className="sm:w-auto"
                data-testid="button-share-link"
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share Link
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-visible">
        <CardHeader>
          <CardTitle className="text-lg">Level Income Structure</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {LEVEL_PERCENTS.map((percent, idx) => (
              <div
                key={idx}
                className="text-center p-4 rounded-md bg-muted/50"
                data-testid={`level-percent-${idx + 1}`}
              >
                <p className="text-xs text-muted-foreground mb-1">Level {idx + 1}</p>
                <p className="text-lg font-bold text-primary">{percent / 100}%</p>
                {stats?.levelIncome && stats.levelIncome[idx] > 0 && (
                  <p className="text-xs text-muted-foreground font-mono mt-1">
                    ${stats.levelIncome[idx].toFixed(2)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <ReferralTree
          referrals={referrals || []}
          levelCounts={levelCounts}
        />
      )}
    </div>
  );
}
