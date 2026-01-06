import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TransactionRow } from "@/components/transaction-row";
import {
  History,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Gift,
  Zap,
  Download,
} from "lucide-react";
import type { Transaction } from "@shared/schema";

const txTypes = [
  { value: "all", label: "All", icon: History },
  { value: "Investment", label: "Investments", icon: ArrowUpRight },
  { value: "Refund", label: "Refunds", icon: ArrowDownLeft },
  { value: "LevelIncome", label: "Level Income", icon: Gift },
  { value: "ROIClaim", label: "ROI Claims", icon: RefreshCw },
  { value: "Activation", label: "Activations", icon: Zap },
];

export default function TransactionsPage() {
  const [activeTab, setActiveTab] = useState("all");

  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const filteredTransactions = transactions?.filter((tx) =>
    activeTab === "all" ? true : tx.txType === activeTab
  ) || [];

  const calculateTotals = () => {
    if (!transactions) return { invested: 0, received: 0 };
    
    const invested = transactions
      .filter((tx) => tx.txType === "Investment" || tx.txType === "Activation")
      .reduce((sum, tx) => sum + tx.amount, 0);
    
    const received = transactions
      .filter((tx) => tx.txType === "Refund" || tx.txType === "LevelIncome" || tx.txType === "ROIClaim")
      .reduce((sum, tx) => sum + tx.amount, 0);
    
    return { invested, received };
  };

  const totals = calculateTotals();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Transactions</h1>
          <p className="text-muted-foreground">
            View your complete transaction history
          </p>
        </div>
        <Button variant="outline" data-testid="button-export-transactions">
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-blue-100 dark:bg-blue-900/30 flex-shrink-0">
                <History className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Transactions</p>
                <p className="text-2xl font-bold font-mono">{transactions?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-red-100 dark:bg-red-900/30 flex-shrink-0">
                <ArrowUpRight className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Invested</p>
                <p className="text-2xl font-bold font-mono">${totals.invested.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-green-100 dark:bg-green-900/30 flex-shrink-0">
                <ArrowDownLeft className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Received</p>
                <p className="text-2xl font-bold font-mono">${totals.received.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-visible">
        <CardHeader>
          <CardTitle className="text-lg">Transaction History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="flex-wrap h-auto gap-1">
              {txTypes.map((type) => (
                <TabsTrigger
                  key={type.value}
                  value={type.value}
                  className="gap-1"
                  data-testid={`tab-tx-${type.value}`}
                >
                  <type.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{type.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={activeTab} className="mt-4">
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center gap-4 p-4">
                      <Skeleton className="h-10 w-10 rounded-md" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                      <Skeleton className="h-5 w-20" />
                    </div>
                  ))}
                </div>
              ) : filteredTransactions.length > 0 ? (
                <div className="space-y-1">
                  {filteredTransactions.map((tx, idx) => (
                    <TransactionRow key={tx.id} transaction={tx} index={idx} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No {activeTab === "all" ? "" : activeTab.toLowerCase()} transactions found</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
