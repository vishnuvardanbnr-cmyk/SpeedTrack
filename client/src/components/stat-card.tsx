import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  suffix?: string;
  className?: string;
  testId?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  suffix = "",
  className,
  testId,
}: StatCardProps) {
  return (
    <Card className={cn("overflow-visible", className)} data-testid={testId}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide truncate">
              {title}
            </p>
            <div className="mt-2 flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-semibold font-mono tabular-nums truncate">
                {typeof value === "number" ? value.toLocaleString() : value}
                {suffix && <span className="text-lg ml-1">{suffix}</span>}
              </span>
              {trend && (
                <span
                  className={cn(
                    "text-sm font-medium",
                    trend.isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                  )}
                >
                  {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
                </span>
              )}
            </div>
          </div>
          <div className="flex-shrink-0 p-3 rounded-md bg-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
