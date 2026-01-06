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
import { Badge } from "@/components/ui/badge";
import { Zap, Check, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTIVATION_FEES, MAX_INVESTMENTS } from "@shared/schema";

interface ActivationModalProps {
  open: boolean;
  onClose: () => void;
  currentLevel: number;
  onActivate: (level: number) => void;
  isPending?: boolean;
}

export function ActivationModal({
  open,
  onClose,
  currentLevel,
  onActivate,
  isPending,
}: ActivationModalProps) {
  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel + 1);

  const levels = ACTIVATION_FEES.map((fee, idx) => ({
    level: idx + 1,
    fee,
    maxInvestment: MAX_INVESTMENTS[idx],
    isActive: idx + 1 <= currentLevel,
    isNext: idx + 1 === currentLevel + 1,
  }));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Activate Your Account
          </DialogTitle>
          <DialogDescription>
            Choose an activation level to unlock investment limits
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {levels.map(({ level, fee, maxInvestment, isActive, isNext }) => (
            <button
              key={level}
              onClick={() => !isActive && setSelectedLevel(level)}
              disabled={isActive}
              className={cn(
                "w-full flex items-center gap-4 p-4 rounded-md border transition-colors text-left",
                isActive
                  ? "bg-muted/50 border-muted cursor-not-allowed"
                  : selectedLevel === level
                  ? "border-primary bg-primary/5"
                  : "border-border hover-elevate"
              )}
              data-testid={`button-level-${level}`}
            >
              <div
                className={cn(
                  "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-semibold",
                  isActive
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : selectedLevel === level
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isActive ? <Check className="h-5 w-5" /> : level}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">Level {level}</span>
                  {isNext && !isActive && (
                    <Badge variant="secondary" className="text-xs">
                      Recommended
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  Max investment: ${maxInvestment.toLocaleString()}
                </p>
              </div>
              
              <div className="text-right flex-shrink-0">
                <p className="font-semibold font-mono">${fee}</p>
                <p className="text-xs text-muted-foreground">USDT</p>
              </div>
            </button>
          ))}
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-activation">
            Cancel
          </Button>
          <Button
            onClick={() => onActivate(selectedLevel)}
            disabled={isPending || selectedLevel <= currentLevel}
            data-testid="button-confirm-activation"
          >
            {isPending ? (
              "Processing..."
            ) : (
              <>
                Activate Level {selectedLevel}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
