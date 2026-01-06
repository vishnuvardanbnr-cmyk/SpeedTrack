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
        
        if (userDetails?.activationLevel) {
          const levelIndex = parseInt(userDetails.activationLevel);
          const maxInv = await getMaxInvestment(levelIndex);
          setMaxInvestAmount(parseFloat(maxInv) || 500);
        }
        
        let poolDisplayNumber = 1;
        const isEligibleFromDetails = userDetails?.eligibleForGlobal === true;
        const isRootLeaderFromDetails = userDetails?.isRootLeader === true;
        
        if (pool) {
          if ((pool.isRootLeader || isRootLeaderFromDetails) && (pool.eligibleForGlobal || isEligibleFromDetails)) {
            poolDisplayNumber = Math.floor(Number(pool.globalPoolNumber) || 1);
          } 
          else if ((pool.isRootLeader || isRootLeaderFromDetails) && pool.hasPersonalPool && pool.personalPoolIndex > 0) {
            poolDisplayNumber = Math.floor(Number(pool.personalPoolIndex) || 1);
          }
          else if (pool.eligibleForGlobal || pool.showGlobalPool || isEligibleFromDetails) {
            poolDisplayNumber = Math.floor(Number(pool.globalPoolNumber) || 1);
          }
          else if (pool.assignedPoolIndex > 0) {
            poolDisplayNumber = Math.floor(Number(pool.assignedPoolIndex) || 1);
          }
        }
        
        setCurrentPool(poolDisplayNumber);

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

  const getPoolStatus = () => {
    if (!poolInfo) return { canInvest: false, poolType: 'none', poolIndex: -1, globalPoolNumber: 1, buttonText: 'Loading...', poolCapacity: 0, poolFilled: 0 };
    
    if (poolInfo.isRootLeader) {
      const hasValidPersonalPool = poolInfo.hasPersonalPool && parseFloat(poolInfo.personalPoolSize) > 0;
      
      if (hasValidPersonalPool) {
        const personalProgress = (parseFloat(poolInfo.personalPoolFilled) / parseFloat(poolInfo.personalPoolSize)) * 100;
        
        if (personalProgress < 100) {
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
    
    return { canInvest: false, poolType: 'none', poolIndex: -1, globalPoolNumber: 1, buttonText: 'No Pool Available', poolCapacity: 0, poolFilled: 0 };
  };

  const poolStatus = getPoolStatus();

  if (isConnected && isCorrectChain && !isActivated) {
    return (
      <main className="min-h-screen pb-20 bg-gradient-to-b from-[#06080f] via-[#0a0e1a] to-dark-primary">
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
    <main className="min-h-screen pb-20 relative overflow-hidden">
      {/* Deep gradient background */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#06080f] via-[#0a0e1a] to-dark-primary -z-10"></div>
      
      {/* Subtle grid pattern */}
      <div className="fixed inset-0 opacity-10 -z-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(rgba(0, 212, 255, 0.03) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(0, 212, 255, 0.03) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}></div>
      </div>
      
      {/* Ambient glow orbs */}
      <div className="fixed top-20 right-0 w-[400px] h-[400px] bg-neon-blue/5 rounded-full blur-[120px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-40 left-0 w-[300px] h-[300px] bg-electric-purple/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
      
      <DashboardHeader />

      <WalletStatus />

      <PoolProgress />

      {/* Stats Section */}
      <section className="px-4 mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 bg-gradient-to-b from-neon-blue to-electric-purple rounded-full"></div>
          <h3 className="text-lg font-orbitron font-bold text-white">Key Statistics</h3>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          {/* Current Pool Card */}
          <div className="relative p-4 rounded-2xl border border-neon-blue/20 bg-gradient-to-br from-neon-blue/10 via-transparent to-transparent overflow-hidden group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-neon-blue/10 rounded-full blur-2xl group-hover:bg-neon-blue/20 transition-all"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-neon-blue/20 flex items-center justify-center">
                  <i className="fas fa-swimming-pool text-neon-blue"></i>
                </div>
                <div className="text-[10px] bg-green-500/20 text-green-400 px-2 py-1 rounded-full border border-green-500/30">
                  Active
                </div>
              </div>
              <div className="text-2xl font-bold text-neon-blue mb-1">Pool #{currentPool}</div>
              <div className="text-xs text-gray-400">Current Pool</div>
            </div>
          </div>

          {/* Total Investment Card */}
          <div className="relative p-4 rounded-2xl border border-electric-purple/20 bg-gradient-to-br from-electric-purple/10 via-transparent to-transparent overflow-hidden group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-electric-purple/10 rounded-full blur-2xl group-hover:bg-electric-purple/20 transition-all"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-electric-purple/20 flex items-center justify-center">
                  <i className="fas fa-coins text-electric-purple"></i>
                </div>
                <div className="text-[10px] bg-electric-purple/20 text-electric-purple px-2 py-1 rounded-full border border-electric-purple/30">
                  Invested
                </div>
              </div>
              <div className="text-2xl font-bold text-electric-purple mb-1">
                {parseFloat(userData?.investedAmount || '0').toFixed(2)}
              </div>
              <div className="text-xs text-gray-400">Total USDT</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          {/* Total Rewards Card */}
          <div className="relative p-4 rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/10 via-transparent to-transparent overflow-hidden group animate-[rewardGlow_3s_ease-in-out_infinite_alternate]">
            <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/10 rounded-full blur-2xl group-hover:bg-green-500/20 transition-all"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <i className="fas fa-trophy text-green-400"></i>
                </div>
                <div className="text-[10px] bg-green-500/20 text-green-400 px-2 py-1 rounded-full border border-green-500/30">
                  Earned
                </div>
              </div>
              <div className="text-2xl font-bold text-green-400 mb-1">
                {parseFloat(rewardData?.totalEarned || '0').toFixed(4)}
              </div>
              <div className="text-xs text-gray-400">Total STT Rewards</div>
              <div className="mt-2 flex items-center gap-1">
                <i className="fas fa-chart-line text-green-400 text-[10px]"></i>
                <span className="text-[10px] text-green-400">Today: +{parseFloat(rewardData?.dailyReward || '0').toFixed(4)}</span>
              </div>
            </div>
          </div>

          {/* Active in Pool Card */}
          <div className="relative p-4 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-transparent to-transparent overflow-hidden group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                  <i className="fas fa-chart-bar text-cyan-400"></i>
                </div>
                <div className="text-[10px] bg-cyan-500/20 text-cyan-400 px-2 py-1 rounded-full border border-cyan-500/30" data-testid="badge-pool-active">
                  Active
                </div>
              </div>
              <div className="text-2xl font-bold text-cyan-400 mb-1" data-testid="text-active-investment">
                {parseFloat(investmentInfo?.activeInvestment || '0').toFixed(2)}
              </div>
              <div className="text-xs text-gray-400">Active in Pool (USDT)</div>
              <div className="mt-2 w-full h-1.5 bg-gray-800/80 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-neon-blue rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, parseFloat(investmentInfo?.activeInvestment || '0') > 0 ? 100 : 0)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Reward Points Card - Full Width */}
        <div className="relative p-5 rounded-2xl border border-yellow-500/20 bg-gradient-to-br from-yellow-500/5 via-transparent to-transparent overflow-hidden" data-testid="card-reward-points">
          <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-yellow-500/20 flex items-center justify-center border border-yellow-500/30">
              <i className="fas fa-star text-yellow-400 text-xl"></i>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white mb-0.5">Reward Points</h4>
                  <p className="text-[10px] text-gray-500">5% of every investment</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-yellow-400" data-testid="text-reward-points">
                    {parseFloat(rewardData?.rewardPoints || '0').toFixed(0)}
                  </div>
                  <div className="text-[10px] text-gray-500">pts</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DailyRewardTimer />

      <GlobalPoolStatus />

      <RootLeaderDashboard />

      {/* Recent Activity Section */}
      {isConnected && isCorrectChain && (
        <section className="px-4 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-gradient-to-b from-electric-purple to-neon-blue rounded-full"></div>
              <h3 className="text-lg font-orbitron font-bold text-white">Recent Activity</h3>
            </div>
            <Link href="/transactions">
              <button className="text-electric-purple text-sm font-medium hover:text-neon-blue transition-colors">
                View All <i className="fas fa-arrow-right ml-1 text-xs"></i>
              </button>
            </Link>
          </div>

          <div className="space-y-3">
            {txLoading ? (
              <div className="text-center py-8">
                <div className="w-10 h-10 mx-auto mb-3 rounded-full border-2 border-neon-blue/30 border-t-neon-blue animate-spin"></div>
                <p className="text-gray-400 text-sm">Loading activity...</p>
              </div>
            ) : recentActions.length === 0 ? (
              <div className="text-center py-8 rounded-2xl border border-gray-800/50 bg-gray-900/30">
                <i className="fas fa-history text-gray-600 text-3xl mb-3"></i>
                <p className="text-gray-500 text-sm">No activity yet</p>
              </div>
            ) : (
              recentActions.map((action, index) => {
                const style = formatActionType(action.action);
                return (
                  <div
                    key={index}
                    className="relative p-4 rounded-2xl border border-gray-800/50 bg-gradient-to-r from-gray-900/80 to-gray-800/50 backdrop-blur-sm overflow-hidden group hover:border-gray-700/50 transition-all"
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gray-700/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="relative z-10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl bg-gray-800/80 flex items-center justify-center border border-gray-700/50`}>
                          <i className={`fas ${style.icon} ${style.color} text-lg`}></i>
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-white">{style.title}</p>
                          <p className="text-[10px] text-gray-500">{formatTimestamp(action.timestamp)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold text-sm ${style.color}`}>
                          {parseFloat(action.amount).toFixed(4)} USDT
                        </p>
                        {action.poolIndex > 0 && (
                          <p className="text-[10px] text-gray-500">Pool #{Math.floor(Number(action.poolIndex) || 0)}</p>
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

      {/* Invest Button */}
      {isConnected && isCorrectChain && isActivated && poolStatus.canInvest && (
        <section className="px-4 mb-8">
          <Button
            onClick={() => setShowInvestModal(true)}
            className="w-full py-4 text-base font-bold shadow-neon-strong"
            data-testid="button-invest-pool"
          >
            <i className="fas fa-plus-circle mr-2"></i>
            {poolStatus.buttonText}
          </Button>
        </section>
      )}

      <BottomNav />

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
          if (account) {
            try {
              const [investment, pool] = await Promise.all([
                getUserInvestmentInfo(account).catch(() => null),
                getUserCurrentPoolInfo(account).catch(() => null)
              ]);
              setInvestmentInfo(investment);
              setPoolInfo(pool);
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
