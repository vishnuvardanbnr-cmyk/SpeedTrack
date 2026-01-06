

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { checkAccountActivation, getUserDetails } from "@/lib/web3/activation";
import { getRewardSummary } from "@/lib/web3/rewards";
import { getRecentActions, formatActionType, formatTimestamp } from "@/lib/web3/transactions";
import { getUserInvestmentInfo, getUserCurrentPoolInfo, getCurrentGlobalPoolIndex, getTotalPools, getPoolInfo, getMaxInvestment } from "@/lib/web3/pools";
import { NETWORK_CONFIG } from "@/lib/web3/config";
import DashboardHeader from "@/components/speedtrack/layout/DashboardHeader";
import BottomNav from "@/components/speedtrack/layout/BottomNav";
import WalletStatus from "@/components/speedtrack/sections/WalletStatus";
import PoolProgress from "@/components/speedtrack/sections/PoolProgress";
import DailyRewardTimer from "@/components/speedtrack/sections/DailyRewardTimer";
import ReferralProgram from "@/components/speedtrack/sections/ReferralProgram";
import GlobalPoolStatus from "@/components/speedtrack/sections/GlobalPoolStatus";
import RootLeaderDashboard from "@/components/speedtrack/sections/RootLeaderDashboard";
import StatCard from "@/components/speedtrack/ui/StatCard";
import ActivationModal from "@/components/speedtrack/modals/ActivationModal";
import PoolInvestModal from "@/components/speedtrack/modals/PoolInvestModal";
import Button from "@/components/speedtrack/ui/Button";
import { Link } from "wouter";
import FlowGuard from "@/components/speedtrack/guards/FlowGuard";

export default function DashboardPage() {
  return (
    <FlowGuard requireComplete={true}>
      <DashboardContent />
    </FlowGuard>
  );
}

function DashboardContent() {
  const { account, isConnected, isCorrectChain } = useWeb3();
  const [isActivated, setIsActivated] = useState(false);
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [currentPool, setCurrentPool] = useState(1);
  const [userData, setUserData] = useState<any>(null);
  const [rewardData, setRewardData] = useState<any>(null);
  const [recentActions, setRecentActions] = useState<any[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [investmentInfo, setInvestmentInfo] = useState<any>(null);
  const [poolInfo, setPoolInfo] = useState<any>(null);
  const [maxInvestAmount, setMaxInvestAmount] = useState(500);

  useEffect(() => {
    async function fetchData() {
      if (!account || !isConnected || !isCorrectChain) return;

      try {
        setTxLoading(true);
        const [activated, userDetails, rewards, actions, investment, pool] = await Promise.all([
          checkAccountActivation(account),
          getUserDetails(account).catch(() => null),
          getRewardSummary(account).catch(() => null),
          getRecentActions(account).catch(() => []),
          getUserInvestmentInfo(account).catch(() => null),
          getUserCurrentPoolInfo(account).catch(() => null)
        ]);

        setIsActivated(activated);
        setUserData(userDetails);
        setRewardData(rewards);
        setRecentActions(actions.slice(0, 5));
        setInvestmentInfo(investment);
        setPoolInfo(pool);
        
        // Fetch max investment based on user's activation level
        if (userDetails?.activationLevel) {
          const levelIndex = parseInt(userDetails.activationLevel);
          const maxInv = await getMaxInvestment(levelIndex);
          setMaxInvestAmount(parseFloat(maxInv) || 500);
        }
        
        // Determine current pool display number
        // For global pools, use the user-facing globalPoolNumber (1, 2, 3...)
        // For personal/assigned pools, use the pool index
        let poolDisplayNumber = 1;
        
        // Check if user is eligible for global from userDetails (more reliable)
        const isEligibleFromDetails = userDetails?.eligibleForGlobal === true;
        const isRootLeaderFromDetails = userDetails?.isRootLeader === true;
        
        // If pool info is available, use globalPoolNumber for global pools
        if (pool) {
          // For root leaders eligible for global, show global pool number
          if ((pool.isRootLeader || isRootLeaderFromDetails) && (pool.eligibleForGlobal || isEligibleFromDetails)) {
            poolDisplayNumber = Math.floor(Number(pool.globalPoolNumber) || 1); // Use user-facing number
          } 
          // For root leaders with personal pool not complete - show as "Personal Pool"
          else if ((pool.isRootLeader || isRootLeaderFromDetails) && pool.hasPersonalPool && pool.personalPoolIndex > 0) {
            poolDisplayNumber = Math.floor(Number(pool.personalPoolIndex) || 1);
          }
          // For regular users with global pool access - show global pool number
          else if (pool.eligibleForGlobal || pool.showGlobalPool || isEligibleFromDetails) {
            poolDisplayNumber = Math.floor(Number(pool.globalPoolNumber) || 1); // Use user-facing number
          }
          // For regular users with assigned pool
          else if (pool.assignedPoolIndex > 0) {
            poolDisplayNumber = Math.floor(Number(pool.assignedPoolIndex) || 1);
          }
        }
        
        setCurrentPool(poolDisplayNumber);

        // CRITICAL: Force activation modal for non-activated users
        if (!activated) {
          setShowActivationModal(true);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setTxLoading(false);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected, isCorrectChain]);

  const handleActivationSuccess = () => {
    setIsActivated(true);
    setShowActivationModal(false);
  };

  // Determine pool eligibility and button text
  const getPoolStatus = () => {
    if (!poolInfo) return { canInvest: false, poolType: 'none', poolIndex: -1, globalPoolNumber: 1, buttonText: 'Loading...', poolCapacity: 0, poolFilled: 0 };
    
    // Debug log pool info
    console.log('Pool Info from contract:', {
      isRootLeader: poolInfo.isRootLeader,
      hasPersonalPool: poolInfo.hasPersonalPool,
      personalPoolIndex: poolInfo.personalPoolIndex,
      personalPoolSize: poolInfo.personalPoolSize,
      eligibleForGlobal: poolInfo.eligibleForGlobal,
      showGlobalPool: poolInfo.showGlobalPool,
      globalPoolIndex: poolInfo.globalPoolIndex,
      assignedPoolIndex: poolInfo.assignedPoolIndex,
      assignedRootLeader: poolInfo.assignedRootLeader
    });
    
    // Root leader logic
    if (poolInfo.isRootLeader) {
      // Check if personal pool exists and is valid (pool size > 0)
      const hasValidPersonalPool = poolInfo.hasPersonalPool && parseFloat(poolInfo.personalPoolSize) > 0;
      
      if (hasValidPersonalPool) {
        const personalProgress = (parseFloat(poolInfo.personalPoolFilled) / parseFloat(poolInfo.personalPoolSize)) * 100;
        
        // Personal pool not complete - invest in personal pool
        if (personalProgress < 100) {
          console.log('Root leader investing in personal pool:', poolInfo.personalPoolIndex);
          return { 
            canInvest: true, 
            poolType: 'personal', 
            poolIndex: poolInfo.personalPoolIndex,
            globalPoolNumber: poolInfo.globalPoolNumber || 1,
            buttonText: 'Invest in Personal Pool',
            poolCapacity: parseFloat(poolInfo.personalPoolSize) || 0,
            poolFilled: parseFloat(poolInfo.personalPoolFilled) || 0
          };
        }
        
        // Personal pool complete, eligible for global
        if (poolInfo.showGlobalPool && poolInfo.eligibleForGlobal) {
          return { 
            canInvest: true, 
            poolType: 'global', 
            poolIndex: poolInfo.globalPoolIndex,
            globalPoolNumber: poolInfo.globalPoolNumber || 1,
            buttonText: `Invest in Global Pool #${poolInfo.globalPoolNumber || 1}`,
            poolCapacity: parseFloat(poolInfo.globalPoolSize) || 0,
            poolFilled: parseFloat(poolInfo.globalPoolFilled) || 0
          };
        }
      }
    } else {
      // Regular user - check if they have an assigned pool or can access global
      // Pool index 0 is valid! Check if assignedPoolSize > 0 to determine if pool exists
      if (poolInfo.showGlobalPool) {
        return { 
          canInvest: true, 
          poolType: 'global', 
          poolIndex: poolInfo.globalPoolIndex,
          globalPoolNumber: poolInfo.globalPoolNumber || 1,
          buttonText: `Invest in Global Pool #${poolInfo.globalPoolNumber || 1}`,
          poolCapacity: parseFloat(poolInfo.globalPoolSize) || 0,
          poolFilled: parseFloat(poolInfo.globalPoolFilled) || 0
        };
      }
      
      // Check assigned pool - pool index 0 IS valid, check by pool size instead
      const hasAssignedPool = parseFloat(poolInfo.assignedPoolSize) > 0 || poolInfo.assignedPoolIndex >= 0;
      if (hasAssignedPool && poolInfo.assignedRootLeader !== '0x0000000000000000000000000000000000000000') {
        return { 
          canInvest: true, 
          poolType: 'assigned', 
          poolIndex: poolInfo.assignedPoolIndex,
          globalPoolNumber: poolInfo.globalPoolNumber || 1,
          buttonText: 'Invest in Current Pool',
          poolCapacity: parseFloat(poolInfo.assignedPoolSize) || 0,
          poolFilled: parseFloat(poolInfo.assignedPoolFilled) || 0
        };
      }
    }
    
    // Debug: log why no pool is available
    console.log('No pool available for investment. poolInfo:', poolInfo);
    return { canInvest: false, poolType: 'none', poolIndex: -1, globalPoolNumber: 1, buttonText: 'No Pool Available', poolCapacity: 0, poolFilled: 0 };
  };

  const poolStatus = getPoolStatus();

  // Block dashboard content for non-activated users
  if (isConnected && isCorrectChain && !isActivated) {
    return (
      <main className="min-h-screen pb-20">
        <DashboardHeader />

        <section className="px-4 py-12">
          <div className="max-w-md mx-auto text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 flex items-center justify-center animate-pulse">
              <i className="fas fa-lock text-white text-4xl"></i>
            </div>
            <h2 className="text-2xl font-orbitron font-bold text-yellow-400 mb-4">
              Account Activation Required
            </h2>
            <p className="text-gray-400 mb-6">
              You need to activate your account before accessing the dashboard and other features.
            </p>
          </div>
        </section>

        <BottomNav />

        <ActivationModal
          isOpen={showActivationModal}
          onClose={() => setShowActivationModal(false)}
          onSuccess={handleActivationSuccess}
          isRequired={true}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-20">
      <DashboardHeader />

      <WalletStatus />

      <PoolProgress />

      <section className="px-4 mb-8">
        <h3 className="text-lg font-orbitron font-bold mb-4">Key Statistics</h3>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <StatCard
            layout="box"
            icon="fa-swimming-pool"
            color="text-neon-blue"
            value={`Pool #${currentPool}`}
            label="Current Pool"
            badge="Active"
            badgeColor="bg-green-500/20 text-green-400"
            gradient="from-neon-blue/10"
            border="border-neon-blue/20"
            progress={75}
          />

          <StatCard
            layout="box"
            icon="fa-coins"
            color="text-electric-purple"
            value={`${parseFloat(userData?.investedAmount || '0').toFixed(2)} USDT`}
            label="Total Investment"
            badge="Invested"
            badgeColor="bg-electric-purple/20 text-electric-purple"
            gradient="from-electric-purple/10"
            border="border-electric-purple/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-gradient-to-br from-green-500/10 to-transparent rounded-2xl p-4 border border-green-500/20 animate-[rewardGlow_3s_ease-in-out_infinite_alternate]">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <i className="fas fa-trophy text-green-400"></i>
              </div>
              <div className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                Earned
              </div>
            </div>
            <div className="text-2xl font-bold text-green-400 mb-1">
              {parseFloat(rewardData?.totalEarned || '0').toFixed(4)} STT
            </div>
            <div className="text-xs text-gray-400">Total Rewards</div>
            <div className="mt-3 flex items-center space-x-2">
              <div className="text-xs text-green-400">
                Today: +{parseFloat(rewardData?.dailyReward || '0').toFixed(4)}
              </div>
              <i className="fas fa-chart-line text-green-400 text-xs"></i>
            </div>
          </div>

          <div className="bg-gradient-to-br from-cyan-500/10 to-transparent rounded-2xl p-4 border border-cyan-500/20">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <i className="fas fa-chart-bar text-cyan-400"></i>
              </div>
              <div className="text-xs bg-cyan-500/20 text-cyan-400 px-2 py-1 rounded-full" data-testid="badge-pool-active">
                Active
              </div>
            </div>
            <div className="text-2xl font-bold text-cyan-400 mb-1" data-testid="text-active-investment">
              {parseFloat(investmentInfo?.activeInvestment || '0').toFixed(2)} USDT
            </div>
            <div className="text-xs text-gray-400">Active in Pool</div>
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Pool #{Math.floor(Number(investmentInfo?.currentPoolIndex) || 0)}</span>
                <span>{parseFloat(investmentInfo?.currentPoolInvestment || '0').toFixed(2)} USDT</span>
              </div>
              <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-neon-blue rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, parseFloat(investmentInfo?.activeInvestment || '0') > 0 ? 100 : 0)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/90 rounded-2xl p-4 border border-slate-600/30" data-testid="card-reward-points">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
              <i className="fas fa-star text-yellow-400"></i>
            </div>
            <div>
              <h4 className="text-cyan-400 font-semibold text-sm">Reward Points</h4>
              <p className="text-gray-400 text-xs">5% of every investment</p>
            </div>
          </div>
          <div className="text-center py-3">
            <div className="text-3xl font-bold text-cyan-400 mb-1" data-testid="text-reward-points">
              {parseFloat(rewardData?.rewardPoints || '0').toFixed(0)} pts
            </div>
            <div className="text-xs text-gray-400">Accumulated from all investments</div>
          </div>
        </div>
      </section>

      <DailyRewardTimer />

      <GlobalPoolStatus />

      <RootLeaderDashboard />

      {isConnected && isCorrectChain && (
        <section className="px-4 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-orbitron font-bold">Recent Activity</h3>
            <Link href="/transactions">
              <button className="text-electric-purple text-sm font-medium">View All</button>
            </Link>
          </div>

          <div className="space-y-3">
            {txLoading ? (
              <div className="text-center text-gray-400 py-4">Loading activity...</div>
            ) : recentActions.length === 0 ? (
              <div className="text-center text-gray-400 py-4">No activity yet</div>
            ) : (
              recentActions.map((action, index) => {
                const style = formatActionType(action.action);
                return (
                  <div
                    key={index}
                    className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-4 border border-gray-700"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center`}>
                          <i className={`fas ${style.icon} ${style.color}`}></i>
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{style.title}</p>
                          <p className="text-xs text-gray-400">{formatTimestamp(action.timestamp)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold text-sm ${style.color}`}>
                          {parseFloat(action.amount).toFixed(4)} USDT
                        </p>
                        {action.poolIndex > 0 && (
                          <p className="text-xs text-gray-400">Pool #{Math.floor(Number(action.poolIndex) || 0)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {isConnected && isCorrectChain && isActivated && poolStatus.canInvest && (
        <section className="px-4 mb-8">
          <Button
            onClick={() => setShowInvestModal(true)}
            className="w-full py-4"
            data-testid="button-invest-pool"
          >
            <i className="fas fa-plus-circle mr-2"></i>
            {poolStatus.buttonText}
          </Button>
        </section>
      )}

      <BottomNav />

      {/* Only show activation modal if not already shown in blocked state */}
      {isActivated && (
        <ActivationModal
          isOpen={showActivationModal}
          onClose={() => setShowActivationModal(false)}
          onSuccess={handleActivationSuccess}
          isRequired={false}
        />
      )}

      <PoolInvestModal
        isOpen={showInvestModal}
        onClose={() => setShowInvestModal(false)}
        onSuccess={async () => {
          setShowInvestModal(false);
          // Refresh pool and investment data after successful investment
          if (account) {
            try {
              const [investment, pool] = await Promise.all([
                getUserInvestmentInfo(account).catch(() => null),
                getUserCurrentPoolInfo(account).catch(() => null)
              ]);
              setInvestmentInfo(investment);
              setPoolInfo(pool);
              console.log('Pool data refreshed after investment:', pool);
            } catch (error) {
              console.error('Failed to refresh data after investment:', error);
            }
          }
        }}
        poolNumber={poolStatus.poolIndex !== undefined && poolStatus.poolIndex >= 0 ? poolStatus.poolIndex : currentPool}
        poolType={poolStatus.poolType}
        globalPoolNumber={poolStatus.globalPoolNumber || currentPool}
        minAmount={10}
        maxAmount={maxInvestAmount}
        poolCapacity={poolStatus.poolCapacity}
        poolFilled={poolStatus.poolFilled}
      />
    </main>
  );
}
