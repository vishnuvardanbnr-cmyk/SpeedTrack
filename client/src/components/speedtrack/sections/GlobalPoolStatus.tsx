

import { useEffect, useState } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getUserCurrentPoolInfo, getPoolInfo, getCurrentGlobalPoolIndex, getTotalPools, getInitialPoolSize } from "@/lib/web3/pools";

interface PoolDisplayInfo {
  poolNumber: number;
  totalInvested: string;
  poolCapacity: string;
  percentFilled: number;
  isActive: boolean;
  poolType: string;
}

export default function GlobalPoolStatus() {
  const { account, isConnected } = useWeb3();
  const [poolInfo, setPoolInfo] = useState<PoolDisplayInfo | null>(null);
  const [isEligible, setIsEligible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadPoolStatus() {
      if (!account || !isConnected) {
        setIsLoading(false);
        return;
      }

      try {
        // Get user's current pool info to determine which pool they should see
        const userPoolInfo = await getUserCurrentPoolInfo(account);
        
        let displayInfo: PoolDisplayInfo | null = null;
        let eligible = false;
        
        // For root leaders
        if (userPoolInfo.isRootLeader) {
          if (userPoolInfo.showGlobalPool && userPoolInfo.eligibleForGlobal) {
            // Root leader eligible for global - show global pool
            const globalPool = await getPoolInfo(userPoolInfo.globalPoolIndex);
            displayInfo = {
              poolNumber: userPoolInfo.globalPoolNumber || 1, // Use user-facing number
              totalInvested: globalPool.currentFilled,
              poolCapacity: globalPool.size,
              percentFilled: globalPool.progress,
              isActive: globalPool.progress < 100,
              poolType: 'global'
            };
            eligible = true;
          } else if (userPoolInfo.hasPersonalPool) {
            // Root leader with personal pool - show personal pool progress
            let poolCapacity = userPoolInfo.personalPoolSize;
            
            // If pool size is 0, get the initial pool size from contract
            if (parseFloat(poolCapacity) === 0) {
              poolCapacity = await getInitialPoolSize();
            }
            
            displayInfo = {
              poolNumber: userPoolInfo.personalPoolIndex || 1,
              totalInvested: userPoolInfo.personalPoolFilled,
              poolCapacity: poolCapacity,
              percentFilled: parseFloat(poolCapacity) > 0 
                ? (parseFloat(userPoolInfo.personalPoolFilled) / parseFloat(poolCapacity)) * 100 
                : 0,
              isActive: true,
              poolType: 'personal'
            };
            eligible = true;
          } else {
            // Root leader without any pool yet - show expected first pool
            const initialSize = await getInitialPoolSize();
            displayInfo = {
              poolNumber: 1,
              totalInvested: '0',
              poolCapacity: initialSize,
              percentFilled: 0,
              isActive: true,
              poolType: 'personal'
            };
            eligible = true;
          }
        } else {
          // Regular user - show their assigned pool from root leader
          if (userPoolInfo.showGlobalPool || userPoolInfo.eligibleForGlobal) {
            // User eligible for global pool through their root leader
            const globalPool = await getPoolInfo(userPoolInfo.globalPoolIndex);
            displayInfo = {
              poolNumber: userPoolInfo.globalPoolNumber || 1, // Use user-facing number
              totalInvested: globalPool.currentFilled,
              poolCapacity: globalPool.size,
              percentFilled: globalPool.progress,
              isActive: globalPool.progress < 100,
              poolType: 'global'
            };
            eligible = true;
          } else if (userPoolInfo.assignedRootLeader && userPoolInfo.assignedRootLeader !== '0x0000000000000000000000000000000000000000') {
            // User has a root leader - check if leader is eligible for global pool first
            try {
              const leaderPoolInfo = await getUserCurrentPoolInfo(userPoolInfo.assignedRootLeader);
              
              // Check if root leader is eligible for global pool - users follow their leader
              if (leaderPoolInfo.showGlobalPool || leaderPoolInfo.eligibleForGlobal) {
                // Root leader is in global pool - show global pool to user
                const globalPool = await getPoolInfo(leaderPoolInfo.globalPoolIndex);
                displayInfo = {
                  poolNumber: leaderPoolInfo.globalPoolNumber || 1,
                  totalInvested: globalPool.currentFilled,
                  poolCapacity: globalPool.size,
                  percentFilled: globalPool.progress,
                  isActive: globalPool.progress < 100,
                  poolType: 'global'
                };
                eligible = true;
                console.log('✅ User following root leader into global pool #', leaderPoolInfo.globalPoolNumber);
              } else {
                // Root leader still in personal pool - show personal pool
                let poolCapacity = leaderPoolInfo.personalPoolSize || '0';
                let poolFilled = leaderPoolInfo.personalPoolFilled || '0';
                
                if (parseFloat(poolCapacity) > 0) {
                  displayInfo = {
                    poolNumber: leaderPoolInfo.personalPoolIndex,
                    totalInvested: poolFilled,
                    poolCapacity: poolCapacity,
                    percentFilled: parseFloat(poolCapacity) > 0 
                      ? (parseFloat(poolFilled) / parseFloat(poolCapacity)) * 100 
                      : 0,
                    isActive: true,
                    poolType: 'assigned'
                  };
                  eligible = true;
                }
              }
            } catch (leaderError) {
              console.log("Failed to get root leader pool:", leaderError);
            }
          }
          
          // Fallback if no pool found from root leader
          if (!displayInfo) {
            // Regular user without assigned pool yet - show expected pool
            const initialSize = await getInitialPoolSize();
            displayInfo = {
              poolNumber: 1,
              totalInvested: '0',
              poolCapacity: initialSize,
              percentFilled: 0,
              isActive: true,
              poolType: 'assigned'
            };
            eligible = true;
          }
        }

        // Fallback: If no pool info found, try to show the current global pool
        if (!displayInfo) {
          try {
            // Get the current global pool or the most recent pool
            let poolIndex = await getCurrentGlobalPoolIndex();
            if (poolIndex === 0) {
              const totalPools = await getTotalPools();
              poolIndex = totalPools > 0 ? totalPools - 1 : 1;
            }
            
            const fallbackPool = await getPoolInfo(poolIndex);
            if (parseFloat(fallbackPool.size) > 0) {
              displayInfo = {
                poolNumber: Math.floor(Number(poolIndex) || 1),
                totalInvested: fallbackPool.currentFilled,
                poolCapacity: fallbackPool.size,
                percentFilled: fallbackPool.progress,
                isActive: fallbackPool.progress < 100,
                poolType: fallbackPool.isGlobal ? 'global' : 'assigned'
              };
              eligible = true;
            }
          } catch (fallbackError) {
            console.log("Fallback pool fetch failed:", fallbackError);
          }
        }

        setPoolInfo(displayInfo);
        setIsEligible(eligible);
      } catch (error) {
        console.error("Error loading global pool status:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadPoolStatus();
    const interval = setInterval(loadPoolStatus, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected]);

  if (!isConnected || isLoading) {
    return null;
  }

  if (!poolInfo) {
    return null;
  }

  const percentFilled = Math.round(poolInfo.percentFilled);

  const poolTitle = poolInfo.poolType === 'global' 
    ? `Global Pool #${Math.floor(Number(poolInfo.poolNumber) || 1)}`
    : poolInfo.poolType === 'personal'
    ? `Personal Pool #${Math.floor(Number(poolInfo.poolNumber) || 1)}`
    : `Pool #${Math.floor(Number(poolInfo.poolNumber) || 1)}`;

  const poolSubtitle = poolInfo.poolType === 'global'
    ? 'Global Investment Pool'
    : poolInfo.poolType === 'personal'
    ? 'Your Personal Pool'
    : 'Your Assigned Pool';

  return (
    <section className="px-4 mb-6 animate-slide-up">
      <div className="glass-card neon-border rounded-2xl p-5 relative overflow-hidden">
        {/* Ambient glow effects */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-neon-blue/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-electric-purple/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="relative w-12 h-12 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[2px] shadow-neon">
                <div className="w-full h-full rounded-full bg-dark-primary flex items-center justify-center">
                  <i className={`fas ${poolInfo.poolType === 'global' ? 'fa-globe' : 'fa-swimming-pool'} text-neon-blue text-xl`}></i>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-orbitron font-bold gradient-text">{poolTitle}</h3>
                <p className="text-xs text-gray-400">{poolSubtitle}</p>
              </div>
            </div>
            {isEligible && (
              <div className="bg-green-500/20 text-green-400 px-3 py-1.5 rounded-full text-xs font-medium border border-green-500/30">
                <i className="fas fa-check-circle mr-1"></i>
                Eligible
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Pool Progress</span>
              <span className="text-sm font-bold text-electric-purple glow-text-purple">{percentFilled}%</span>
            </div>
            <div className="h-3 bg-gray-800/80 rounded-full overflow-hidden border border-gray-700/50">
              <div
                className="h-full bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue transition-all duration-500 rounded-full shadow-neon"
                style={{ width: `${Math.min(percentFilled, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30 text-center">
              <p className="text-[10px] text-gray-400 mb-1">Filled (USDT)</p>
              <p className="text-lg font-bold text-neon-blue">{parseFloat(poolInfo.totalInvested).toFixed(0)}</p>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30 text-center">
              <p className="text-[10px] text-gray-400 mb-1">Capacity (USDT)</p>
              <p className="text-lg font-bold text-electric-purple">{parseFloat(poolInfo.poolCapacity).toFixed(0)}</p>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30 text-center">
              <p className="text-[10px] text-gray-400 mb-1">Status</p>
              <p className={`text-lg font-bold ${poolInfo.isActive ? 'text-green-400' : 'text-yellow-400'}`}>
                {poolInfo.isActive ? 'Active' : 'Closed'}
              </p>
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center px-3 py-2 bg-gray-800/30 rounded-lg">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${poolInfo.isActive ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-xs text-gray-400">
                {poolInfo.isActive ? 'Active & Accepting Investments' : 'Pool Completed'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
