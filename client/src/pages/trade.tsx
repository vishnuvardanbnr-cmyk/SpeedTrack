

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { sellST, calculateSellAmount, getSTPrice } from "@/lib/web3/trading";
import { getUserCurrentPoolInfo, investInPool, getPoolInfo, UserPoolInfo, getActiveInvestment } from "@/lib/web3/pools";
import { getUserDetails } from "@/lib/web3/activation";
import { getVirtualBalance } from "@/lib/web3/virtualWallet";
import { showToast } from "@/lib/toast";
import Header from "@/components/speedtrack/layout/Header";
import BottomNav from "@/components/speedtrack/layout/BottomNav";
import Button from "@/components/speedtrack/ui/Button";
import ProtectedPage from "@/components/speedtrack/guards/ProtectedPage";

const MAX_INVESTMENTS = [500, 1000, 2000, 5000, 10000];

export default function TradePage() {
  return (
    <ProtectedPage>
      <TradeContent />
    </ProtectedPage>
  );
}

function TradeContent() {
  const { account, balances, isConnected, isCorrectChain, refreshBalances } = useWeb3();
  const [sellAmount, setSellAmount] = useState("");
  const [estimatedUSDT, setEstimatedUSDT] = useState("0");
  const [sellPrice, setSellPrice] = useState("0.9");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [poolInfo, setPoolInfo] = useState<UserPoolInfo | null>(null);
  const [investAmount, setInvestAmount] = useState("");
  const [isInvesting, setIsInvesting] = useState(false);
  const [currentPoolProgress, setCurrentPoolProgress] = useState(0);
  const [userLimit, setUserLimit] = useState(500);
  const [activeInvestment, setActiveInvestment] = useState(0);
  const [poolCapacity, setPoolCapacity] = useState(0);
  const [poolFilled, setPoolFilled] = useState(0);
  const [virtualWalletBalance, setVirtualWalletBalance] = useState("0");

  useEffect(() => {
    async function fetchPrice() {
      try {
        const priceData = await getSTPrice();
        setSellPrice(priceData.sellPrice);
      } catch (error) {
        console.error("Failed to fetch price:", error);
      }
    }

    fetchPrice();
    const interval = setInterval(fetchPrice, 30000);
    return () => clearInterval(interval);
  }, []);
  
  useEffect(() => {
    async function fetchPoolInfo() {
      if (!account || !isConnected) return;
      
      try {
        const [info, userDetails, activeInv, vBalance] = await Promise.all([
          getUserCurrentPoolInfo(account),
          getUserDetails(account),
          getActiveInvestment(account),
          getVirtualBalance(account)
        ]);
        
        setPoolInfo(info);
        setVirtualWalletBalance(vBalance);
        
        const level = parseInt(userDetails.activationLevel || '1');
        const maxInv = level > 0 && level <= 5 ? MAX_INVESTMENTS[level - 1] : 500;
        setUserLimit(maxInv);
        setActiveInvestment(parseFloat(activeInv) || 0);
        
        // Calculate pool progress and set pool capacity/filled
        if (info.isRootLeader && info.hasPersonalPool) {
          const personalProgress = parseFloat(info.personalPoolSize) > 0 
            ? (parseFloat(info.personalPoolFilled) / parseFloat(info.personalPoolSize)) * 100 
            : 0;
          
          if (personalProgress >= 100 && info.showGlobalPool) {
            const globalProgress = parseFloat(info.globalPoolSize) > 0 
              ? (parseFloat(info.globalPoolFilled) / parseFloat(info.globalPoolSize)) * 100 
              : 0;
            setCurrentPoolProgress(globalProgress);
            setPoolCapacity(parseFloat(info.globalPoolSize) || 0);
            setPoolFilled(parseFloat(info.globalPoolFilled) || 0);
          } else {
            setCurrentPoolProgress(personalProgress);
            setPoolCapacity(parseFloat(info.personalPoolSize) || 0);
            setPoolFilled(parseFloat(info.personalPoolFilled) || 0);
          }
        } else if (!info.isRootLeader && info.assignedPoolIndex > 0) {
          const assignedProgress = parseFloat(info.assignedPoolSize) > 0 
            ? (parseFloat(info.assignedPoolFilled) / parseFloat(info.assignedPoolSize)) * 100 
            : 0;
          setCurrentPoolProgress(assignedProgress);
          setPoolCapacity(parseFloat(info.assignedPoolSize) || 0);
          setPoolFilled(parseFloat(info.assignedPoolFilled) || 0);
        }
      } catch (error) {
        console.error("Failed to fetch pool info:", error);
      }
    }

    fetchPoolInfo();
    const interval = setInterval(fetchPoolInfo, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected]);

  useEffect(() => {
    async function calculateEstimate() {
      if (sellAmount) {
        try {
          const usdt = await calculateSellAmount(sellAmount);
          setEstimatedUSDT(usdt);
        } catch (error) {
          setEstimatedUSDT("0");
        }
      }
    }

    calculateEstimate();
  }, [sellAmount]);

  const handleSell = async () => {
    if (!account || !isConnected || !isCorrectChain) {
      showToast("Please connect your wallet");
      return;
    }

    const amount = parseFloat(sellAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast("Please enter a valid amount");
      return;
    }

    if (amount > parseFloat(balances.st)) {
      showToast("Insufficient ST balance");
      return;
    }

    try {
      setIsProcessing(true);
      showToast("Processing sell transaction...");
      const tx = await sellST(sellAmount);
      await tx.wait();
      showToast("ST tokens sold successfully!");
      await refreshBalances();
      setSellAmount("");
      setEstimatedUSDT("0");
    } catch (error: any) {
      showToast(error.message || "Failed to sell ST tokens");
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Determine pool eligibility and type
  const getPoolStatus = () => {
    if (!poolInfo) return { canInvest: false, poolType: 'none', poolIndex: 0, globalPoolNumber: 1, buttonText: '' };
    
    // Root leader logic
    if (poolInfo.isRootLeader) {
      if (poolInfo.hasPersonalPool) {
        const personalProgress = parseFloat(poolInfo.personalPoolSize) > 0 
          ? (parseFloat(poolInfo.personalPoolFilled) / parseFloat(poolInfo.personalPoolSize)) * 100 
          : 0;
        
        // Personal pool not complete - invest in personal pool
        if (personalProgress < 100) {
          return { 
            canInvest: true, 
            poolType: 'personal', 
            poolIndex: poolInfo.personalPoolIndex,
            globalPoolNumber: poolInfo.globalPoolNumber || 1,
            buttonText: 'Invest in Personal Pool'
          };
        }
        
        // Personal pool complete, eligible for global
        if (poolInfo.showGlobalPool && poolInfo.eligibleForGlobal) {
          return { 
            canInvest: true, 
            poolType: 'global', 
            poolIndex: poolInfo.globalPoolIndex,
            globalPoolNumber: poolInfo.globalPoolNumber || 1,
            buttonText: `Invest in Global Pool #${poolInfo.globalPoolNumber || 1}`
          };
        }
      }
    } else {
      // Regular user - can invest in assigned pool
      if (poolInfo.assignedPoolIndex > 0) {
        return { 
          canInvest: true, 
          poolType: 'assigned', 
          poolIndex: poolInfo.assignedPoolIndex,
          globalPoolNumber: poolInfo.globalPoolNumber || 1,
          buttonText: 'Invest in Current Pool'
        };
      }
    }
    
    return { canInvest: false, poolType: 'none', poolIndex: 0, globalPoolNumber: 1, buttonText: '' };
  };
  
  const poolStatus = getPoolStatus();
  
  const handleInvest = async () => {
    if (!account || !isConnected || !isCorrectChain) {
      showToast("Please connect your wallet");
      return;
    }
    
    const amount = parseFloat(investAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast("Please enter a valid investment amount");
      return;
    }
    
    if (amount > parseFloat(virtualWalletBalance)) {
      showToast("Insufficient virtual wallet balance. Please deposit funds first.");
      return;
    }
    
    // Re-verify eligibility before investing
    try {
      setIsInvesting(true);
      showToast("Verifying eligibility...");
      
      const freshInfo = await getUserCurrentPoolInfo(account);
      setPoolInfo(freshInfo);
      
      const freshStatus = getPoolStatus();
      if (!freshStatus.canInvest) {
        showToast("You are not currently eligible to invest");
        setIsInvesting(false);
        return;
      }
      
      showToast(`Investing in ${freshStatus.poolType} pool...`);
      
      const tx = await investInPool(freshStatus.poolIndex, investAmount, account);
      await tx.wait();
      
      showToast("Investment successful!");
      
      // Immediately refresh balances and pool info in parallel
      const [_, updatedInfo] = await Promise.all([
        refreshBalances(),
        getUserCurrentPoolInfo(account)
      ]);
      
      setPoolInfo(updatedInfo);
      setInvestAmount("");
      
      // Update pool progress immediately based on new info
      if (updatedInfo.isRootLeader && updatedInfo.hasPersonalPool) {
        const personalProgress = parseFloat(updatedInfo.personalPoolSize) > 0 
          ? (parseFloat(updatedInfo.personalPoolFilled) / parseFloat(updatedInfo.personalPoolSize)) * 100 
          : 0;
        
        if (personalProgress >= 100 && updatedInfo.showGlobalPool) {
          const globalProgress = parseFloat(updatedInfo.globalPoolSize) > 0 
            ? (parseFloat(updatedInfo.globalPoolFilled) / parseFloat(updatedInfo.globalPoolSize)) * 100 
            : 0;
          setCurrentPoolProgress(globalProgress);
        } else {
          setCurrentPoolProgress(personalProgress);
        }
      } else if (!updatedInfo.isRootLeader && updatedInfo.assignedPoolIndex > 0) {
        const assignedProgress = parseFloat(updatedInfo.assignedPoolSize) > 0 
          ? (parseFloat(updatedInfo.assignedPoolFilled) / parseFloat(updatedInfo.assignedPoolSize)) * 100 
          : 0;
        setCurrentPoolProgress(assignedProgress);
      }
      
    } catch (error: any) {
      console.error("Investment error:", error);
      showToast(error.message || "Failed to invest");
    } finally {
      setIsInvesting(false);
    }
  };

  return (
    <main className="min-h-screen pb-20">
      <Header />

      <section className="px-4 mb-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-orbitron font-bold text-neon-blue mb-2">
            Sell ST Tokens
          </h1>
          <p className="text-gray-400">Convert your ST tokens to USDT</p>
        </div>

        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 border border-gray-700">
          {/* Current Price Display */}
          <div className="bg-gray-800/50 rounded-xl p-4 text-center mb-6">
            <p className="text-xs text-gray-400 mb-1">Current Sell Price</p>
            <p className="text-3xl font-bold text-green-400">${parseFloat(sellPrice).toFixed(4)}</p>
            <p className="text-xs text-gray-500 mt-1">per ST token</p>
          </div>

          {/* ST Balance Display */}
          <div className="bg-gradient-to-r from-electric-purple/10 to-neon-blue/10 rounded-xl p-4 border border-electric-purple/30 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-electric-purple/20 flex items-center justify-center">
                  <i className="fas fa-coins text-electric-purple"></i>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Your ST Balance</p>
                  <p className="text-xl font-bold text-white">{parseFloat(balances.st).toFixed(4)} ST</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Worth</p>
                <p className="text-lg font-semibold text-green-400">
                  ${(parseFloat(balances.st) * parseFloat(sellPrice)).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Sell Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Amount to Sell (ST)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={sellAmount}
                  onChange={(e) => setSellAmount(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-20 text-white focus:outline-none focus:border-neon-blue"
                  placeholder="0.00"
                  disabled={isProcessing}
                  step="0.01"
                />
                <button
                  type="button"
                  onClick={() => setSellAmount(balances.st)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neon-blue text-sm font-bold hover:text-electric-purple"
                  disabled={isProcessing}
                >
                  MAX
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Available: {parseFloat(balances.st).toFixed(4)} ST
              </p>
            </div>

            {/* Estimated USDT */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-400">You will receive</span>
                <span className="text-2xl font-bold text-green-400">
                  {parseFloat(estimatedUSDT).toFixed(4)} USDT
                </span>
              </div>
            </div>

            {/* Sell Button */}
            <Button
              onClick={handleSell}
              disabled={isProcessing || !sellAmount || parseFloat(sellAmount) <= 0}
              className="w-full py-4"
            >
              {isProcessing ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Processing...
                </>
              ) : (
                <>
                  <i className="fas fa-exchange-alt mr-2"></i>
                  Sell ST Tokens
                </>
              )}
            </Button>
          </div>
        </div>
      </section>

      {/* Pool Investment Section - Only show if eligible */}
      {poolStatus.canInvest && (() => {
        const userRemaining = Math.max(0, userLimit - activeInvestment);
        const poolAvailable = poolCapacity > 0 ? Math.max(0, poolCapacity - poolFilled) : 999999;
        const effectiveMax = Math.min(userRemaining, poolAvailable, parseFloat(virtualWalletBalance) || 0);
        const quickAmounts = [50, 100, 250, 500].filter(a => a <= effectiveMax && a >= 10);
        
        return (
        <section className="px-4 mb-8">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-6 border border-gray-700">
            <div className="text-center mb-5">
              <h2 className="text-xl font-orbitron font-bold text-neon-blue mb-1">
                Pool Investment
              </h2>
              <p className="text-gray-400 text-xs">
                {poolStatus.poolType === 'global' 
                  ? 'Personal pool complete! Invest in global pool.'
                  : poolStatus.poolType === 'personal'
                  ? 'Invest in your personal pool to grow your team.'
                  : 'Invest in your assigned pool to earn returns.'}
              </p>
            </div>

            {/* User Limit Info */}
            <div className="bg-gray-800/50 rounded-xl p-3 mb-3 border border-gray-700/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400">Your Investment Limit</span>
                <span className="text-xs font-bold text-neon-blue">${userLimit.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400">Already Invested</span>
                <span className="text-xs text-gray-300">${activeInvestment.toFixed(2)}</span>
              </div>
              <div className="h-px bg-gray-700 my-2"></div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white">Remaining Limit</span>
                <span className={`text-sm font-bold ${userRemaining > 0 ? 'text-green-400' : 'text-red-400'}`}>
                  ${userRemaining.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Pool Capacity Info */}
            <div className="bg-gray-800/50 rounded-xl p-3 mb-3 border border-gray-700/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400">
                  {poolStatus.poolType === 'global' ? 'Global Pool' : 
                   poolStatus.poolType === 'personal' ? 'Personal Pool' : 'Pool'} Capacity
                </span>
                <span className="text-xs font-bold text-electric-purple">
                  ${poolCapacity > 0 ? poolCapacity.toLocaleString() : 'Unlimited'}
                </span>
              </div>
              {poolCapacity > 0 && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-400">Pool Filled</span>
                    <span className="text-xs text-gray-300">${poolFilled.toFixed(2)}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden mb-2">
                    <div 
                      className="h-full bg-gradient-to-r from-electric-purple to-neon-blue transition-all duration-500"
                      style={{ width: `${currentPoolProgress}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">Available Space</span>
                    <span className={`text-sm font-bold ${poolAvailable > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      ${poolAvailable.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Virtual Wallet Balance Display */}
            <div className="bg-neon-blue/10 rounded-xl p-3 border border-neon-blue/20 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <i className="fas fa-wallet text-neon-blue text-sm"></i>
                  <span className="text-xs text-gray-300">Virtual Wallet Balance</span>
                </div>
                <span className="text-sm font-bold text-white">
                  ${parseFloat(virtualWalletBalance || '0').toFixed(2)}
                </span>
              </div>
              <a href="/funds" className="text-xs text-neon-blue hover:underline mt-1 block">
                Deposit more funds
              </a>
            </div>

            {/* Investment Form */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Investment Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={investAmount}
                    onChange={(e) => setInvestAmount(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-24 text-white text-lg font-bold focus:outline-none focus:border-neon-blue"
                    placeholder="0.00"
                    disabled={isInvesting}
                    step="1"
                    min="10"
                    data-testid="input-invest-amount"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                    <span className="text-gray-400 text-sm">USDT</span>
                    <button
                      type="button"
                      onClick={() => setInvestAmount(Math.max(0, effectiveMax).toFixed(2))}
                      className="text-neon-blue text-xs font-bold hover:text-electric-purple px-2 py-1 bg-neon-blue/10 rounded"
                      disabled={isInvesting}
                      data-testid="button-invest-max"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Amount Buttons */}
              {quickAmounts.length > 0 && (
                <div className="flex gap-2">
                  {quickAmounts.map((qa) => (
                    <button
                      key={qa}
                      type="button"
                      onClick={() => setInvestAmount(qa.toString())}
                      className="flex-1 py-2 text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                      data-testid={`button-quick-amount-${qa}`}
                    >
                      ${qa}
                    </button>
                  ))}
                </div>
              )}

              {/* Investment Button */}
              <button
                onClick={handleInvest}
                disabled={isInvesting || !investAmount || parseFloat(investAmount) <= 0 || userRemaining <= 0 || effectiveMax < 10}
                className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-neon-blue to-electric-purple text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                data-testid="button-invest-pool"
              >
                {isInvesting ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Processing...
                  </>
                ) : (
                  <>
                    <i className="fas fa-rocket mr-2"></i>
                    {poolStatus.buttonText}
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
        );
      })()}

      <section className="px-4 mb-8">
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl p-4 border border-blue-500/30">
          <h3 className="font-semibold mb-3">
            <i className="fas fa-info-circle mr-2"></i>
            How to Get ST Tokens
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-neon-blue/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-neon-blue font-bold text-xs">1</span>
              </div>
              <div>
                <p className="text-white font-medium">Invest in Pools</p>
                <p className="text-gray-400 text-xs">Get 10% of your investment as ST tokens automatically</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-electric-purple/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-electric-purple font-bold text-xs">2</span>
              </div>
              <div>
                <p className="text-white font-medium">Accumulate Rewards</p>
                <p className="text-gray-400 text-xs">ST tokens accumulate with each investment you make</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-400 font-bold text-xs">3</span>
              </div>
              <div>
                <p className="text-white font-medium">Sell Anytime</p>
                <p className="text-gray-400 text-xs">Convert your ST tokens to USDT whenever you want</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-2xl p-4 border border-yellow-500/30 mt-4">
          <h3 className="font-semibold mb-3 text-yellow-400">
            <i className="fas fa-chart-line mr-2"></i>
            Trading Information
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Trading Fee</span>
              <span className="text-white">0%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Price Spread</span>
              <span className="text-white">10% (built into sell price)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Min. Sell Amount</span>
              <span className="text-white">0.01 ST</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Instant Settlement</span>
              <span className="text-green-400">✓ Yes</span>
            </div>
          </div>
        </div>
      </section>

      <BottomNav />
    </main>
  );
}
