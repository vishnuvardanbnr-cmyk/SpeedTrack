

import { useState, useEffect } from "react";
import Button from "@/components/speedtrack/ui/Button";
import { investInPool } from "@/lib/web3/pools";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { showToast } from "@/lib/toast";
import { parseInvestmentError } from "@/lib/web3/errorParser";
import { getUserDetails } from "@/lib/web3/activation";
import { getActiveInvestment } from "@/lib/web3/pools";
import { getVirtualBalance } from "@/lib/web3/virtualWallet";

interface PoolInvestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  poolNumber: number;
  poolType?: string;
  globalPoolNumber?: number;
  minAmount?: number;
  poolCapacity?: number;
  poolFilled?: number;
}

const MAX_INVESTMENTS = [500, 1000, 2000, 5000, 10000];

export default function PoolInvestModal({ 
  isOpen, 
  onClose, 
  onSuccess,
  poolNumber,
  poolType = 'assigned',
  globalPoolNumber = 1,
  minAmount = 10,
  poolCapacity = 0,
  poolFilled = 0
}: PoolInvestModalProps) {
  const { account, refreshBalances } = useWeb3();
  const [amount, setAmount] = useState("");
  const [isInvesting, setIsInvesting] = useState(false);
  const [userLimit, setUserLimit] = useState(500);
  const [activeInvestment, setActiveInvestment] = useState(0);
  const [virtualBalance, setVirtualBalance] = useState("0");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchUserLimits() {
      if (!account || !isOpen) return;
      
      setIsLoading(true);
      try {
        const [userDetails, activeInv, vBalance] = await Promise.all([
          getUserDetails(account),
          getActiveInvestment(account),
          getVirtualBalance(account)
        ]);
        
        const level = parseInt(userDetails.activationLevel || '1');
        const maxInv = level > 0 && level <= 5 ? MAX_INVESTMENTS[level - 1] : 500;
        setUserLimit(maxInv);
        setActiveInvestment(parseFloat(activeInv) || 0);
        setVirtualBalance(vBalance);
      } catch (error) {
        console.error('Error fetching user limits:', error);
        setUserLimit(500);
        setActiveInvestment(0);
        setVirtualBalance("0");
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserLimits();
  }, [account, isOpen]);

  if (!isOpen) return null;

  const poolAvailable = poolCapacity > 0 ? Math.max(0, poolCapacity - poolFilled) : 999999;
  const userRemaining = Math.max(0, userLimit - activeInvestment);
  const effectiveMax = Math.min(userRemaining, poolAvailable, parseFloat(virtualBalance) || 0);
  const poolFillPercent = poolCapacity > 0 ? Math.min(100, (poolFilled / poolCapacity) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!account) {
      showToast("Please connect your wallet first");
      return;
    }

    const investAmount = parseFloat(amount);
    if (isNaN(investAmount) || investAmount < minAmount) {
      showToast(`Minimum investment is ${minAmount} USDT`);
      return;
    }

    if (investAmount > userRemaining) {
      showToast(`Exceeds your remaining limit of ${userRemaining.toFixed(2)} USDT`);
      return;
    }

    if (investAmount > poolAvailable) {
      showToast(`Only ${poolAvailable.toFixed(2)} USDT available in pool`);
      return;
    }

    if (investAmount > parseFloat(virtualBalance)) {
      showToast("Insufficient virtual wallet balance. Please deposit funds first.");
      return;
    }

    try {
      setIsInvesting(true);
      showToast("Processing investment...");
      
      const tx = await investInPool(poolNumber, amount, account);
      await tx.wait();
      
      showToast("Investment successful!");
      await refreshBalances();
      onSuccess();
      onClose();
      setAmount("");
    } catch (error: any) {
      console.error('Investment error:', error);
      const errorMessage = parseInvestmentError(error);
      showToast(errorMessage, 'error');
    } finally {
      setIsInvesting(false);
    }
  };

  const handleMaxClick = () => {
    setAmount(Math.max(0, effectiveMax).toFixed(2));
  };

  const quickAmounts = [50, 100, 250, 500].filter(a => a <= effectiveMax && a >= minAmount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-[#0d1117] to-[#161b22] rounded-2xl p-5 max-w-sm w-full border border-gray-700/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-neon-blue to-electric-purple flex items-center justify-center">
              <i className={`fas ${poolType === 'global' ? 'fa-globe' : 'fa-layer-group'} text-white`}></i>
            </div>
            <div>
              <h2 className="font-orbitron font-bold text-white text-sm">
                {poolType === 'global' ? `Global Pool #${globalPoolNumber}` : 'Personal Pool'}
              </h2>
              <p className="text-xs text-gray-400">Invest & Earn 0.3% Daily</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center" data-testid="button-close-modal">
            <i className="fas fa-times text-gray-400 text-sm"></i>
          </button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center">
            <i className="fas fa-spinner fa-spin text-neon-blue text-2xl"></i>
            <p className="text-gray-400 text-sm mt-2">Loading limits...</p>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-4">
              <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-400">Your Investment Limit</span>
                  <span className="text-xs font-bold text-neon-blue">${userLimit.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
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

              <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-400">Pool Capacity</span>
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
                        style={{ width: `${poolFillPercent}%` }}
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

              <div className="bg-neon-blue/10 rounded-xl p-3 border border-neon-blue/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <i className="fas fa-wallet text-neon-blue text-sm"></i>
                    <span className="text-xs text-gray-300">Virtual Wallet Balance</span>
                  </div>
                  <span className="text-sm font-bold text-white">
                    ${parseFloat(virtualBalance || '0').toFixed(2)}
                  </span>
                </div>
                <a href="/funds" className="text-xs text-neon-blue hover:underline mt-1 block">
                  Deposit more funds
                </a>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Investment Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-20 text-white text-lg font-bold focus:outline-none focus:border-neon-blue"
                    placeholder="0.00"
                    disabled={isInvesting}
                    step="0.01"
                    min={minAmount}
                    data-testid="input-invest-amount"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                    <span className="text-gray-400 text-sm">USDT</span>
                    <button
                      type="button"
                      onClick={handleMaxClick}
                      className="text-neon-blue text-xs font-bold hover:text-electric-purple px-2 py-1 bg-neon-blue/10 rounded"
                      disabled={isInvesting}
                      data-testid="button-max-amount"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              </div>

              {quickAmounts.length > 0 && (
                <div className="flex gap-2">
                  {quickAmounts.map((qa) => (
                    <button
                      key={qa}
                      type="button"
                      onClick={() => setAmount(qa.toString())}
                      className="flex-1 py-2 text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                      data-testid={`button-quick-amount-${qa}`}
                    >
                      ${qa}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  onClick={onClose}
                  disabled={isInvesting}
                  className="flex-1 bg-gray-700 hover:bg-gray-600"
                  data-testid="button-cancel-invest"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isInvesting || userRemaining <= 0 || effectiveMax < minAmount}
                  className="flex-1"
                  data-testid="button-confirm-invest"
                >
                  {isInvesting ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Processing...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-rocket mr-2"></i>
                      Invest
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
