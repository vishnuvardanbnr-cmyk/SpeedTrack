import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, AlertCircle, Check } from "lucide-react";
import type { PoolInfo } from "@shared/schema";
import { MAX_INVESTMENTS } from "@shared/schema";

interface InvestModalProps {
  open: boolean;
  onClose: () => void;
  pool: PoolInfo | null;
  userLevel: number;
  onInvest: (poolId: number, amount: number) => void;
  isPending?: boolean;
}

export function InvestModal({
  open,
  onClose,
  pool,
  userLevel,
  onInvest,
  isPending,
}: InvestModalProps) {
  const [amount, setAmount] = useState("");
  
  if (!pool) return null;

  const maxAmount = Math.min(
    MAX_INVESTMENTS[userLevel - 1] || 500,
    pool.size - pool.filled
  );
  
  const numAmount = parseFloat(amount) || 0;
  const isValid = numAmount >= 10 && numAmount <= maxAmount;
  
  const breakdown = {
    capital: numAmount * 0.3333,
    levelIncome: numAmount * 0.12,
    stTokens: numAmount * 0.1667,
    reserve: numAmount * 0.33,
    reward: numAmount * 0.05,
  };

  const handleSetMax = () => {
    setAmount(maxAmount.toString());
  };

  const handleSubmit = () => {
    if (isValid) {
      onInvest(pool.id, numAmount);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Invest in Pool #{pool.id}
          </DialogTitle>
          <DialogDescription>
            {pool.isGlobal ? "Global Pool" : "Personal Pool"} - ${pool.size.toLocaleString()} total
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Investment Amount (USDT)</Label>
            <div className="flex gap-2">
              <Input
                id="amount"
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={10}
                max={maxAmount}
                className="font-mono"
                data-testid="input-invest-amount"
              />
              <Button variant="outline" onClick={handleSetMax} data-testid="button-max-amount">
                MAX
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Min: $10 | Max: ${maxAmount.toLocaleString()} (Level {userLevel} limit)
            </p>
          </div>

          {numAmount > 0 && (
            <div className="space-y-2 p-4 rounded-md bg-muted/50">
              <p className="text-sm font-medium">Distribution Breakdown</p>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Capital Return (33.33%)</span>
                  <span className="font-mono">${breakdown.capital.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Level Income (12%)</span>
                  <span className="font-mono">${breakdown.levelIncome.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ST Tokens (16.67%)</span>
                  <span className="font-mono">${breakdown.stTokens.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reserve (33%)</span>
                  <span className="font-mono">${breakdown.reserve.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reward Points (5%)</span>
                  <span className="font-mono">${breakdown.reward.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {!isValid && numAmount > 0 && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {numAmount < 10
                ? "Minimum investment is $10"
                : `Maximum investment is $${maxAmount.toLocaleString()}`}
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-invest">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isPending || !isValid}
            data-testid="button-confirm-invest"
          >
            {isPending ? (
              "Processing..."
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Confirm Investment
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
