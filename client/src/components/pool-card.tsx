import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Users, TrendingUp } from "lucide-react";
import type { PoolInfo } from "@shared/schema";

interface PoolCardProps {
  pool: PoolInfo;
  onInvest: (poolId: number) => void;
  disabled?: boolean;
}

export function PoolCard({ pool, onInvest, disabled }: PoolCardProps) {
  const progress = pool.progress;
  const remaining = pool.size - pool.filled;

  return (
    <Card className="overflow-visible" data-testid={`card-pool-${pool.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <CardTitle className="text-lg truncate">
            {pool.isGlobal ? "Global Pool" : "Personal Pool"}
          </CardTitle>
          <Badge variant={pool.isGlobal ? "default" : "secondary"} className="flex-shrink-0">
            {pool.isGlobal ? "Global" : "Personal"}
          </Badge>
        </div>
        <div className="flex-shrink-0 p-2 rounded-md bg-primary/10">
          {pool.isGlobal ? (
            <Users className="h-5 w-5 text-primary" />
          ) : (
            <TrendingUp className="h-5 w-5 text-primary" />
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-mono font-medium">{progress.toFixed(1)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Pool Size</p>
            <p className="text-lg font-semibold font-mono">${pool.size.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Remaining</p>
            <p className="text-lg font-semibold font-mono">${remaining.toLocaleString()}</p>
          </div>
        </div>
        
        <Button
          className="w-full"
          onClick={() => onInvest(pool.id)}
          disabled={disabled || progress >= 100}
          data-testid={`button-invest-pool-${pool.id}`}
        >
          {progress >= 100 ? "Pool Filled" : "Invest Now"}
        </Button>
      </CardContent>
    </Card>
  );
}
