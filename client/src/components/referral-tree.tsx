import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, ChevronRight } from "lucide-react";
import type { User } from "@shared/schema";

interface ReferralNodeProps {
  user: User;
  level: number;
  children?: User[];
}

function ReferralNode({ user, level, children }: ReferralNodeProps) {
  const initials = user.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user.walletAddress.slice(2, 4).toUpperCase();

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50 hover-elevate">
        <Avatar className="h-10 w-10 flex-shrink-0">
          <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{user.name || "Anonymous"}</p>
          <p className="text-sm text-muted-foreground font-mono truncate">
            {user.walletAddress.slice(0, 10)}...{user.walletAddress.slice(-6)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <Badge variant={user.isActivated ? "default" : "secondary"}>
            {user.isActivated ? `Lvl ${user.activationLevel}` : "Inactive"}
          </Badge>
          {user.isRootLeader && (
            <Badge variant="outline" className="border-amber-500 text-amber-600 dark:text-amber-400">
              Leader
            </Badge>
          )}
        </div>
      </div>
      
      {children && children.length > 0 && (
        <div className="ml-6 pl-4 border-l-2 border-muted space-y-2">
          {children.map((child) => (
            <ReferralNode key={child.id} user={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

interface ReferralTreeProps {
  referrals: User[];
  levelCounts: number[];
}

export function ReferralTree({ referrals, levelCounts }: ReferralTreeProps) {
  const totalReferrals = levelCounts.reduce((sum, count) => sum + count, 0);

  return (
    <Card className="overflow-visible">
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-md bg-primary/10 flex-shrink-0">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg">Your Team</CardTitle>
            <p className="text-sm text-muted-foreground">{totalReferrals} total members</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {levelCounts.map((count, idx) => (
            <div
              key={idx}
              className="text-center p-2 rounded-md bg-muted/50"
              data-testid={`text-level-count-${idx + 1}`}
            >
              <p className="text-xs text-muted-foreground">L{idx + 1}</p>
              <p className="font-semibold font-mono">{count}</p>
            </div>
          ))}
        </div>
        
        {referrals.length > 0 ? (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {referrals.map((referral) => (
              <ReferralNode key={referral.id} user={referral} level={1} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No referrals yet</p>
            <p className="text-sm">Share your referral code to start building your team</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
