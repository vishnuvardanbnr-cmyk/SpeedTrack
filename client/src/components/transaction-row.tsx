import { ArrowUpRight, ArrowDownLeft, RefreshCw, Gift, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Transaction } from "@shared/schema";

interface TransactionRowProps {
  transaction: Transaction;
  index: number;
}

const txTypeConfig = {
  Investment: {
    icon: ArrowUpRight,
    label: "Investment",
    color: "text-blue-600 dark:text-blue-400",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
  },
  Refund: {
    icon: ArrowDownLeft,
    label: "Refund",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-100 dark:bg-green-900/30",
  },
  LevelIncome: {
    icon: Gift,
    label: "Level Income",
    color: "text-purple-600 dark:text-purple-400",
    bgColor: "bg-purple-100 dark:bg-purple-900/30",
  },
  ROIClaim: {
    icon: RefreshCw,
    label: "ROI Claim",
    color: "text-amber-600 dark:text-amber-400",
    bgColor: "bg-amber-100 dark:bg-amber-900/30",
  },
  Activation: {
    icon: Zap,
    label: "Activation",
    color: "text-pink-600 dark:text-pink-400",
    bgColor: "bg-pink-100 dark:bg-pink-900/30",
  },
};

export function TransactionRow({ transaction, index }: TransactionRowProps) {
  const config = txTypeConfig[transaction.txType as keyof typeof txTypeConfig] || txTypeConfig.Investment;
  const Icon = config.icon;
  const date = transaction.timestamp ? new Date(transaction.timestamp) : new Date();

  return (
    <div
      className="flex items-center gap-4 p-4 hover-elevate rounded-md"
      data-testid={`row-transaction-${index}`}
    >
      <div className={cn("p-2 rounded-md flex-shrink-0", config.bgColor)}>
        <Icon className={cn("h-4 w-4", config.color)} />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium truncate">{config.label}</span>
          {transaction.level && (
            <Badge variant="outline" className="text-xs flex-shrink-0">
              Level {transaction.level}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      
      <div className="text-right flex-shrink-0">
        <p className={cn(
          "font-semibold font-mono tabular-nums",
          transaction.txType === "Investment" || transaction.txType === "Activation"
            ? "text-red-600 dark:text-red-400"
            : "text-green-600 dark:text-green-400"
        )}>
          {transaction.txType === "Investment" || transaction.txType === "Activation" ? "-" : "+"}
          ${transaction.amount.toLocaleString()}
        </p>
      </div>
    </div>
  );
}
