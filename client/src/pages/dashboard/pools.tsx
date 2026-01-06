import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, TrendingUp, Coins, CheckCircle } from "lucide-react";
import type { PoolInfo, Investment } from "@shared/schema";

export default function PoolsPage() {
  const { data: pools, isLoading: poolsLoading } = useQuery<PoolInfo[]>({
    queryKey: ["/api/pools/active"],
  });

  const { data: myInvestments, isLoading: investmentsLoading } = useQuery<Investment[]>({
    queryKey: ["/api/investments/me"],
  });

  const activePools = pools?.filter((p) => p.progress < 100) || [];
  const filledPools = pools?.filter((p) => p.progress >= 100) || [];

  const isLoading = poolsLoading || investmentsLoading;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">My Pools</h1>
        <p className="text-muted-foreground">
          Track your investments and pool progress
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-primary/10 flex-shrink-0">
                <Coins className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Pools</p>
                <p className="text-2xl font-bold font-mono">{pools?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-green-100 dark:bg-green-900/30 flex-shrink-0">
                <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Pools</p>
                <p className="text-2xl font-bold font-mono">{activePools.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-visible">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-md bg-blue-100 dark:bg-blue-900/30 flex-shrink-0">
                <CheckCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Filled Pools</p>
                <p className="text-2xl font-bold font-mono">{filledPools.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList>
          <TabsTrigger value="active" data-testid="tab-active-pools">
            Active ({activePools.length})
          </TabsTrigger>
          <TabsTrigger value="filled" data-testid="tab-filled-pools">
            Filled ({filledPools.length})
          </TabsTrigger>
          <TabsTrigger value="investments" data-testid="tab-my-investments">
            My Investments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12 rounded-md" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-2 w-full" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : activePools.length > 0 ? (
            <div className="space-y-4">
              {activePools.map((pool) => (
                <Card key={pool.id} className="overflow-visible" data-testid={`pool-row-${pool.id}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className={`p-3 rounded-md flex-shrink-0 ${pool.isGlobal ? "bg-purple-100 dark:bg-purple-900/30" : "bg-blue-100 dark:bg-blue-900/30"}`}>
                          {pool.isGlobal ? (
                            <Users className={`h-6 w-6 ${pool.isGlobal ? "text-purple-600 dark:text-purple-400" : "text-blue-600 dark:text-blue-400"}`} />
                          ) : (
                            <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">Pool #{pool.id}</span>
                            <Badge variant={pool.isGlobal ? "default" : "secondary"}>
                              {pool.isGlobal ? "Global" : "Personal"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {pool.owner ? `Owner: ${pool.owner.slice(0, 8)}...` : "Open Pool"}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex-1 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-mono">{pool.progress.toFixed(1)}%</span>
                        </div>
                        <Progress value={pool.progress} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span className="font-mono">${pool.filled.toLocaleString()}</span>
                          <span className="font-mono">${pool.size.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Active Pools</h2>
                <p className="text-muted-foreground">
                  All pools are currently filled
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="filled" className="space-y-4">
          {filledPools.length > 0 ? (
            <div className="space-y-4">
              {filledPools.map((pool) => (
                <Card key={pool.id} className="overflow-visible opacity-75" data-testid={`filled-pool-${pool.id}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-md bg-green-100 dark:bg-green-900/30 flex-shrink-0">
                          <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">Pool #{pool.id}</span>
                            <Badge variant="outline" className="border-green-500 text-green-600 dark:text-green-400">
                              Filled
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground font-mono">
                            ${pool.size.toLocaleString()} USDT
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Completed</p>
                        <p className="font-semibold text-green-600 dark:text-green-400">100%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <CheckCircle className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Filled Pools Yet</h2>
                <p className="text-muted-foreground">
                  Completed pools will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="investments" className="space-y-4">
          {investmentsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : myInvestments && myInvestments.length > 0 ? (
            <div className="space-y-4">
              {myInvestments.map((investment) => (
                <Card key={investment.id} className="overflow-visible" data-testid={`investment-${investment.id}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-md bg-primary/10 flex-shrink-0">
                          <Coins className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold">Pool #{investment.poolId}</p>
                          <p className="text-sm text-muted-foreground">
                            {investment.timestamp ? new Date(investment.timestamp).toLocaleDateString() : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold font-mono">${investment.amount.toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground">USDT</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Coins className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Investments Yet</h2>
                <p className="text-muted-foreground">
                  Your investments will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
