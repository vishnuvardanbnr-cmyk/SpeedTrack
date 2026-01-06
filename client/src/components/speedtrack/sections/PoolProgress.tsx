

import { useEffect, useState } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getUserDetails } from "@/lib/web3/activation";
import { getUserCurrentPoolInfo, getInitialPoolSize, getCurrentGlobalPoolIndex, getTotalPools, getPoolInfo } from "@/lib/web3/pools";

export default function PoolProgress() {
  const { account, isConnected, isCorrectChain } = useWeb3();
  const [poolData, setPoolData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [poolType, setPoolType] = useState<'personal' | 'global' | 'referrer'>('global');

  useEffect(() => {
    async function fetchPoolData() {
      if (!isConnected || !isCorrectChain || !account) {
        setLoading(false);
        return;
      }

      try {
        // Try using getUserCurrentPoolInfo first for accurate data
        const userPoolInfo = await getUserCurrentPoolInfo(account);
        console.log("DEBUG PoolProgress - userPoolInfo:", {
          isRootLeader: userPoolInfo.isRootLeader,
          assignedPoolIndex: userPoolInfo.assignedPoolIndex,
          assignedPoolSize: userPoolInfo.assignedPoolSize,
          assignedPoolFilled: userPoolInfo.assignedPoolFilled,
          showGlobalPool: userPoolInfo.showGlobalPool,
          personalPoolSize: userPoolInfo.personalPoolSize,
          personalPoolFilled: userPoolInfo.personalPoolFilled
        });
        const isLeader = userPoolInfo.isRootLeader;
        const userEligibleForGlobal = userPoolInfo.eligibleForGlobal;
        
        let newPoolData = null;
        
        if (isLeader && userEligibleForGlobal && userPoolInfo.showGlobalPool) {
          // Root leader who is eligible for global - show global pool (they've graduated)
          setPoolType('global');
          const size = parseFloat(userPoolInfo.globalPoolSize);
          const filled = parseFloat(userPoolInfo.globalPoolFilled);
          const percent = size > 0 ? (filled / size) * 100 : 0;
          
          if (size > 0) {
            newPoolData = {
              poolNumber: Math.floor(Number(userPoolInfo.globalPoolNumber) || 1), // Use user-facing number
              capacity: userPoolInfo.globalPoolSize,
              currentAmount: userPoolInfo.globalPoolFilled,
              filled: percent >= 100,
              progress: percent,
              investorCount: 0
            };
          }
        } else if (isLeader && userPoolInfo.hasPersonalPool) {
          // Root leader still filling personal pools - show their current personal pool
          setPoolType('personal');
          const size = parseFloat(userPoolInfo.personalPoolSize);
          const filled = parseFloat(userPoolInfo.personalPoolFilled);
          const percent = size > 0 ? (filled / size) * 100 : 0;
          
          if (size > 0) {
            newPoolData = {
              poolNumber: Math.floor(Number(userPoolInfo.personalPoolIndex) || 1),
              capacity: userPoolInfo.personalPoolSize,
              currentAmount: userPoolInfo.personalPoolFilled,
              filled: percent >= 100,
              progress: percent,
              investorCount: 0
            };
          } else {
            // Pool size is 0, fetch initial pool size from contract
            const initialSize = await getInitialPoolSize();
            newPoolData = {
              poolNumber: Math.floor(Number(userPoolInfo.personalPoolIndex) || 1),
              capacity: initialSize,
              currentAmount: '0',
              filled: false,
              progress: 0,
              investorCount: 0
            };
          }
        } else {
          // Regular user: use assigned pool info from getUserCurrentPoolInfo
          const userDetails = await getUserDetails(account);
          const referrerAddress = userDetails?.referrer;
          
          console.log("DEBUG: Regular user path - referrer:", referrerAddress?.slice(0, 10), 
            "rootLeader:", userPoolInfo.assignedRootLeader?.slice(0, 10),
            "showGlobalPool:", userPoolInfo.showGlobalPool);
          
          if (referrerAddress && referrerAddress !== '0x0000000000000000000000000000000000000000') {
            // Check if user should see global pool or referrer's pool
            if (userPoolInfo.showGlobalPool) {
              // Show global pool
              setPoolType('global');
              const size = parseFloat(userPoolInfo.globalPoolSize);
              const filled = parseFloat(userPoolInfo.globalPoolFilled);
              const percent = size > 0 ? (filled / size) * 100 : 0;
              
              if (size > 0) {
                newPoolData = {
                  poolNumber: Math.floor(Number(userPoolInfo.globalPoolNumber) || 1), // Use user-facing number
                  capacity: userPoolInfo.globalPoolSize,
                  currentAmount: userPoolInfo.globalPoolFilled,
                  filled: percent >= 100,
                  progress: percent,
                  investorCount: 0
                };
              }
            } else {
              // Show root leader's current active pool (not the next/assigned pool)
              setPoolType('referrer');
              const rootLeaderAddress = userPoolInfo.assignedRootLeader;
              
              // Fetch root leader's current pool info to show the SAME pool they see
              if (rootLeaderAddress && rootLeaderAddress !== '0x0000000000000000000000000000000000000000') {
                try {
                  const leaderPoolInfo = await getUserCurrentPoolInfo(rootLeaderAddress);
                  
                  // Use the personal pool data directly from leaderPoolInfo (no strict condition checks)
                  const poolSize = parseFloat(leaderPoolInfo.personalPoolSize || '0');
                  const poolFilled = parseFloat(leaderPoolInfo.personalPoolFilled || '0');
                  const percent = poolSize > 0 ? (poolFilled / poolSize) * 100 : 0;
                  
                  if (poolSize > 0) {
                    newPoolData = {
                      poolNumber: Math.floor(Number(leaderPoolInfo.personalPoolIndex) || 1),
                      capacity: leaderPoolInfo.personalPoolSize,
                      currentAmount: leaderPoolInfo.personalPoolFilled,
                      filled: percent >= 100,
                      progress: percent,
                      investorCount: 0,
                      referrerAddress: referrerAddress.slice(0, 6) + '...' + referrerAddress.slice(-4)
                    };
                  }
                } catch (poolError) {
                  console.log("Failed to get root leader pool info:", poolError);
                }
              }
              
              // Fallback if fetch failed or pool not found
              if (!newPoolData) {
                // Try to get data from root leader if available
                if (rootLeaderAddress && rootLeaderAddress !== '0x0000000000000000000000000000000000000000') {
                  try {
                    const leaderInfo = await getUserCurrentPoolInfo(rootLeaderAddress);
                    console.log("DEBUG FALLBACK: leaderInfo.personalPoolSize =", leaderInfo.personalPoolSize);
                    const fallbackSize = leaderInfo.personalPoolSize && parseFloat(leaderInfo.personalPoolSize) > 0 
                      ? leaderInfo.personalPoolSize 
                      : await getInitialPoolSize();
                    newPoolData = {
                      poolNumber: Math.floor(Number(leaderInfo.personalPoolIndex) || 1),
                      capacity: fallbackSize,
                      currentAmount: leaderInfo.personalPoolFilled || '0',
                      filled: false,
                      progress: 0,
                      investorCount: 0,
                      referrerAddress: referrerAddress.slice(0, 6) + '...' + referrerAddress.slice(-4)
                    };
                  } catch (e) {
                    const initialSize = await getInitialPoolSize();
                    newPoolData = {
                      poolNumber: 1,
                      capacity: initialSize,
                      currentAmount: '0',
                      filled: false,
                      progress: 0,
                      investorCount: 0,
                      referrerAddress: referrerAddress.slice(0, 6) + '...' + referrerAddress.slice(-4)
                    };
                  }
                } else {
                  const initialSize = await getInitialPoolSize();
                  newPoolData = {
                    poolNumber: 1,
                    capacity: initialSize,
                    currentAmount: '0',
                    filled: false,
                    progress: 0,
                    investorCount: 0,
                    referrerAddress: referrerAddress.slice(0, 6) + '...' + referrerAddress.slice(-4)
                  };
                }
              }
            }
          } else {
            // No referrer, show global pool using fallback below
            setPoolType('global');
          }
        }
        
        // Fallback: If no pool data found, fetch using getPoolInfo directly
        if (!newPoolData) {
          try {
            let poolIndex = await getCurrentGlobalPoolIndex();
            if (poolIndex === 0) {
              const totalPools = await getTotalPools();
              poolIndex = totalPools > 0 ? totalPools - 1 : 1;
            }
            
            const fallbackPool = await getPoolInfo(poolIndex);
            if (parseFloat(fallbackPool.size) > 0) {
              setPoolType(fallbackPool.isGlobal ? 'global' : 'personal');
              newPoolData = {
                poolNumber: Math.floor(Number(poolIndex) || 1),
                capacity: fallbackPool.size,
                currentAmount: fallbackPool.currentFilled,
                filled: fallbackPool.progress >= 100,
                progress: fallbackPool.progress,
                investorCount: 0
              };
            }
          } catch (fallbackError) {
            console.log("Fallback pool fetch failed:", fallbackError);
          }
        }
        
        // Final fallback with zeros
        if (!newPoolData) {
          newPoolData = {
            poolNumber: 0,
            capacity: '0',
            currentAmount: '0',
            filled: false,
            progress: 0,
            investorCount: 0
          };
        }
        
        setPoolData(newPoolData);
      } catch (error: any) {
        console.error("Failed to fetch pool data:", error?.message || error);
        setPoolData({
          poolNumber: 0,
          capacity: '0',
          currentAmount: '0',
          filled: false,
          progress: 0,
          investorCount: 0
        });
      } finally {
        setLoading(false);
      }
    }

    fetchPoolData();
    const interval = setInterval(fetchPoolData, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected, isCorrectChain]);

  if (loading || !poolData) {
    return (
      <section className="px-4 mb-8">
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 border border-gray-700">
          <div className="text-center text-gray-400">Loading pool data...</div>
        </div>
      </section>
    );
  }

  const cycleNumber = Math.floor(Number(poolData.poolNumber) || 0);
  const completion = Math.round(poolData.progress || 0);
  const participants = poolData.investorCount || 0;
  const currentAmount = parseFloat(poolData.currentAmount || '0');
  const capacity = parseFloat(poolData.capacity || '0');
  const totalPool = `${currentAmount.toFixed(2)} USDT`;
  const timeLeft = poolData.filled ? "Completed" : "Active";
  
  const getPoolTitle = () => {
    switch (poolType) {
      case 'personal':
        return 'Your Personal Pool';
      case 'referrer':
        return "Referrer's Pool";
      case 'global':
      default:
        return 'Global Pool Progress';
    }
  };
  
  const getPoolSubtitle = () => {
    switch (poolType) {
      case 'personal':
        return `Pool #${cycleNumber}`;
      case 'referrer':
        return poolData?.referrerAddress ? `Leader: ${poolData.referrerAddress}` : `Pool #${cycleNumber}`;
      case 'global':
      default:
        return `Global Pool #${cycleNumber}`;
    }
  };
  
  const poolTitle = getPoolTitle();
  const poolSubtitle = getPoolSubtitle();
  
  return (
    <section className="px-4 mb-8">
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-orbitron font-bold text-neon-blue">
              {poolTitle}
            </h2>
            <p className="text-sm text-gray-400">{poolSubtitle}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-electric-purple">{completion}%</div>
            <div className="text-xs text-gray-400">Completion</div>
          </div>
        </div>

        <div className="relative mb-6">
          <div className="h-16 bg-gray-800 rounded-2xl overflow-hidden relative">
            <div className="absolute inset-0 pool-progress-track opacity-30"></div>
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue rounded-2xl transition-all duration-1000 ease-out"
              style={{ width: `${completion}%` }}
            ></div>

            <div
              className="absolute top-1/2 transform -translate-y-1/2 transition-all duration-1000 ease-out animate-floating"
              style={{ left: `${completion - 4}%` }}
            >
              <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center border-2 border-white">
                <i className="fas fa-car text-dark-primary text-sm"></i>
              </div>
            </div>

            <div className="absolute top-0 left-1/4 w-1 h-full bg-gray-600 opacity-50"></div>
            <div className="absolute top-0 left-1/2 w-1 h-full bg-gray-600 opacity-50"></div>
            <div className="absolute top-0 left-3/4 w-1 h-full bg-gray-600 opacity-50"></div>
          </div>

          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>Start</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>Finish</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-lg font-bold text-neon-blue">{currentAmount.toFixed(0)}</div>
            <div className="text-xs text-gray-400">Filled (USDT)</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-electric-purple">{capacity.toFixed(0)}</div>
            <div className="text-xs text-gray-400">Capacity (USDT)</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-green-400">{timeLeft}</div>
            <div className="text-xs text-gray-400">Status</div>
          </div>
        </div>
      </div>
    </section>
  );
}
