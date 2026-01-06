import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PoolCard } from "@/components/pool-card";
import { InvestModal } from "@/components/invest-modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Users, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User, PoolInfo } from "@shared/schema";

export default function InvestPage() {
  const [selectedPool, setSelectedPool] = useState<PoolInfo | null>(null);
  const { toast } = useToast();

  const { data: user, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/users/me"],
  });

  const { data: pools, isLoading: poolsLoading } = useQuery<PoolInfo[]>({
    queryKey: ["/api/pools/active"],
  });

  const investMutation = useMutation({
    mutationFn: async ({ poolId, amount }: { poolId: number; amount: number }) => {
      return await apiRequest("POST", "/api/investments", { poolId, amount });
    },
    onSuccess: () => {
      toast({
        title: "Investment Successful",
        description: "Your investment has been processed.",
      });
      setSelectedPool(null);
      queryClient.invalidateQueries({ queryKey: ["/api/pools/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Investment Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleInvest = (poolId: number, amount: number) => {
    investMutation.mutate({ poolId, amount });
  };

  const personalPools = pools?.filter((p) => !p.isGlobal) || [];
  const globalPools = pools?.filter((p) => p.isGlobal) || [];

  const isLoading = userLoading || poolsLoading;

  if (!user?.isActivated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Invest</h1>
          <p className="text-muted-foreground">
            Choose a pool and start investing
          </p>
        </div>

        <Card className="overflow-visible">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="p-4 rounded-full bg-amber-100 dark:bg-amber-900/30 mb-4">
              <AlertCircle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Account Not Activated</h2>
            <p className="text-muted-foreground max-w-md mb-6">
              You need to activate your account before you can invest in pools. 
              Choose an activation level to unlock investment features.
            </p>
            <Button data-testid="button-go-activate">
              Activate Now
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Invest</h1>
          <p className="text-muted-foreground">
            Choose a pool and start investing
          </p>
        </div>
        <Badge variant="outline" className="w-fit">
          Level {user.activationLevel} | Max: ${[500, 1000, 2000, 5000, 10000][(user.activationLevel || 1) - 1]?.toLocaleString()}
        </Badge>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all-pools">All Pools</TabsTrigger>
          <TabsTrigger value="personal" data-testid="tab-personal-pools">
            <TrendingUp className="h-4 w-4 mr-2" />
            Personal
          </TabsTrigger>
          <TabsTrigger value="global" data-testid="tab-global-pools">
            <Users className="h-4 w-4 mr-2" />
            Global
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-6">
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-32" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Skeleton className="h-2 w-full" />
                    <div className="grid grid-cols-2 gap-4">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : pools && pools.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pools.map((pool) => (
                <PoolCard
                  key={pool.id}
                  pool={pool}
                  onInvest={(poolId) => setSelectedPool(pools.find((p) => p.id === poolId) || null)}
                />
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Active Pools</h2>
                <p className="text-muted-foreground">
                  Check back soon for new investment opportunities
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="personal" className="space-y-6">
          {personalPools.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {personalPools.map((pool) => (
                <PoolCard
                  key={pool.id}
                  pool={pool}
                  onInvest={(poolId) => setSelectedPool(pools?.find((p) => p.id === poolId) || null)}
                />
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Personal Pools</h2>
                <p className="text-muted-foreground">
                  Personal pools are created when root leaders register
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="global" className="space-y-6">
          {globalPools.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {globalPools.map((pool) => (
                <PoolCard
                  key={pool.id}
                  pool={pool}
                  onInvest={(poolId) => setSelectedPool(pools?.find((p) => p.id === poolId) || null)}
                />
              ))}
            </div>
          ) : (
            <Card className="overflow-visible">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Global Pools</h2>
                <p className="text-muted-foreground">
                  Global pools will appear here when available
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <InvestModal
        open={!!selectedPool}
        onClose={() => setSelectedPool(null)}
        pool={selectedPool}
        userLevel={user.activationLevel || 1}
        onInvest={handleInvest}
        isPending={investMutation.isPending}
      />
    </div>
  );
}
