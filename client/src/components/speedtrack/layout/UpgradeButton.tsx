

import { useState, useRef, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { activateAccount, getUserDetails } from "@/lib/web3/activation";
import { showToast } from "@/lib/toast";
import { parseActivationError } from "@/lib/web3/errorParser";

export default function UpgradeButton() {
  const { account, isConnected, refreshBalances } = useWeb3();
  const [isOpen, setIsOpen] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [currentLevel, setCurrentLevel] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const upgradeLevels = [
    { level: 0, fee: "10", maxInvestment: "500", label: "Starter", icon: "fa-seedling", color: "gray" },
    { level: 1, fee: "20", maxInvestment: "1,000", label: "Bronze", icon: "fa-medal", color: "amber" },
    { level: 2, fee: "30", maxInvestment: "2,000", label: "Silver", icon: "fa-star", color: "slate" },
    { level: 3, fee: "50", maxInvestment: "5,000", label: "Gold", icon: "fa-crown", color: "yellow" },
    { level: 4, fee: "100", maxInvestment: "10,000", label: "Platinum", icon: "fa-gem", color: "cyan" },
  ];

  useEffect(() => {
    async function fetchCurrentLevel() {
      if (!account || !isConnected) return;
      
      try {
        const userDetails = await getUserDetails(account);
        const level = parseInt(userDetails.activationLevel || '0');
        setCurrentLevel(level);
      } catch (error) {
        console.error('Error fetching user level:', error);
        setCurrentLevel(0);
      }
    }

    fetchCurrentLevel();
  }, [account, isConnected]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleUpgrade = async (levelIndex: number) => {
    if (!account) {
      showToast("Please connect your wallet first", 'error');
      return;
    }

    const targetLevel = levelIndex + 1;
    
    if (targetLevel <= currentLevel) {
      showToast("You can only upgrade to a higher level", 'warning');
      return;
    }

    try {
      setIsUpgrading(true);
      setIsOpen(false);
      
      const selectedPackage = upgradeLevels[levelIndex];
      showToast(`Upgrading to ${selectedPackage.label} (${selectedPackage.fee} USDT)...`, 'info');
      
      const tx = await activateAccount(levelIndex, account);
      showToast("Transaction submitted! Waiting for confirmation...", 'info');
      
      await tx.wait();
      
      showToast(`Successfully upgraded to ${selectedPackage.label}!`, 'success');
      
      setCurrentLevel(targetLevel);
      await refreshBalances();
      
    } catch (error: any) {
      console.error('Upgrade error:', error);
      const errorMessage = parseActivationError(error);
      showToast(errorMessage, 'error');
    } finally {
      setIsUpgrading(false);
    }
  };

  if (!isConnected) return null;

  const currentPackage = currentLevel > 0 ? upgradeLevels[currentLevel - 1] : null;
  const canUpgrade = currentLevel < 5;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isUpgrading || !canUpgrade}
        data-testid="button-upgrade-dropdown"
        className={`
          w-full flex items-center justify-between
          px-3 py-2.5 rounded-xl
          ${canUpgrade 
            ? 'bg-gradient-to-r from-electric-purple/80 to-neon-blue/80 hover:from-electric-purple hover:to-neon-blue' 
            : 'bg-gray-700'
          }
          text-white font-medium text-sm
          transition-all duration-200
          disabled:opacity-60 disabled:cursor-not-allowed
          border border-white/10
        `}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
            <i className={`fas ${currentPackage?.icon || 'fa-arrow-up'} text-xs`}></i>
          </div>
          <div className="text-left">
            <p className="text-xs opacity-70">
              {isUpgrading ? 'Processing...' : (canUpgrade ? 'Upgrade' : 'Max Level')}
            </p>
            <p className="font-semibold text-sm">
              {currentPackage?.label || 'Not Activated'}
            </p>
          </div>
        </div>
        {canUpgrade && (
          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} text-xs opacity-70`}></i>
        )}
      </button>

      {isOpen && !isUpgrading && canUpgrade && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#0d1117] border border-gray-700/50 rounded-xl shadow-2xl overflow-hidden z-50">
          <div className="p-3 border-b border-gray-700/50 bg-gray-800/50">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">Current Level</span>
              <span className="text-sm font-bold text-neon-blue">
                {currentPackage?.label || 'None'}
              </span>
            </div>
          </div>
          
          <div className="p-2 space-y-1.5 max-h-[280px] overflow-y-auto">
            {upgradeLevels.map((pkg, idx) => {
              const pkgLevel = idx + 1;
              const isCurrent = pkgLevel === currentLevel;
              const isLower = pkgLevel < currentLevel;
              const isUpgrade = pkgLevel > currentLevel;

              return (
                <button
                  key={pkg.level}
                  onClick={() => handleUpgrade(pkg.level)}
                  disabled={isCurrent || isLower}
                  data-testid={`button-upgrade-level-${pkg.level}`}
                  className={`
                    w-full p-3 rounded-lg text-left
                    transition-all duration-200
                    ${isCurrent 
                      ? 'bg-neon-blue/15 border border-neon-blue/30 cursor-default' 
                      : isLower
                      ? 'bg-gray-800/30 cursor-not-allowed opacity-40'
                      : 'bg-gray-800/50 hover:bg-gray-700/70 border border-transparent hover:border-gray-600'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <div className={`
                      w-10 h-10 rounded-lg flex items-center justify-center
                      ${isCurrent ? 'bg-neon-blue/20' : isUpgrade ? 'bg-electric-purple/20' : 'bg-gray-700/50'}
                    `}>
                      <i className={`fas ${pkg.icon} ${
                        isCurrent ? 'text-neon-blue' : isUpgrade ? 'text-electric-purple' : 'text-gray-500'
                      }`}></i>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm ${
                          isCurrent ? 'text-neon-blue' : isUpgrade ? 'text-white' : 'text-gray-500'
                        }`}>
                          {pkg.label}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] bg-neon-blue/20 text-neon-blue px-1.5 py-0.5 rounded font-medium">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Max Investment: {pkg.maxInvestment} USDT
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className={`font-bold ${
                        isCurrent ? 'text-neon-blue' : isUpgrade ? 'text-green-400' : 'text-gray-500'
                      }`}>
                        ${pkg.fee}
                      </p>
                      {isUpgrade && (
                        <p className="text-[10px] text-green-400/70">Upgrade</p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-2.5 bg-gray-800/30 border-t border-gray-700/50">
            <p className="text-[11px] text-gray-500 text-center flex items-center justify-center gap-1.5">
              <i className="fas fa-info-circle"></i>
              Higher levels unlock larger investments
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
