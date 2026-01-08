

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { activateAccount, checkAccountActivation } from "@/lib/web3/activation";
import { showToast } from "@/lib/toast";
import { parseActivationError } from "@/lib/web3/errorParser";
import Button from "@/components/speedtrack/ui/Button";

export default function ActivatePage() {
  const [, setLocation] = useLocation();
  const { account, isConnected, refreshBalances } = useWeb3();
  const [selectedLevel, setSelectedLevel] = useState(0);
  const [activationFee, setActivationFee] = useState("10");
  const [isActivating, setIsActivating] = useState(false);

  const activationLevels = [
    { level: 0, fee: "10", maxInvestment: "500" },
    { level: 1, fee: "20", maxInvestment: "1,000" },
    { level: 2, fee: "30", maxInvestment: "2,000" },
    { level: 3, fee: "50", maxInvestment: "5,000" },
    { level: 4, fee: "100", maxInvestment: "10,000" },
  ];

  useEffect(() => {
    async function checkActivation() {
      if (!account || !isConnected) return;
      
      try {
        const isActivated = await checkAccountActivation(account);
        if (isActivated) {
          showToast("Your account is already activated!", 'info');
          setLocation('/dashboard');
        }
      } catch (error) {
        console.error('Error checking activation:', error);
      }
    }
    
    checkActivation();
  }, [account, isConnected, setLocation]);

  const handleActivate = async () => {
    if (!account) {
      showToast("Please connect your wallet first", 'error');
      return;
    }

    try {
      setIsActivating(true);
      showToast("Processing activation...", 'info');
      
      const tx = await activateAccount(selectedLevel, account);
      showToast("Transaction submitted! Waiting for confirmation...", 'info');
      
      await tx.wait();
      
      showToast("Account activated successfully!", 'success');
      
      await refreshBalances();
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      window.location.href = '/profile';
    } catch (error: any) {
      console.error('Activation error:', error);
      const errorMessage = parseActivationError(error);
      showToast(errorMessage, 'error');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#06080f] via-[#0a0e1a] to-[#111629] flex flex-col">
      <header className="px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => setLocation('/')}
          className="w-10 h-10 rounded-full bg-gray-800/80 flex items-center justify-center"
          data-testid="button-back"
        >
          <i className="fas fa-arrow-left text-neon-blue"></i>
        </button>
        <h1 className="text-lg font-orbitron font-bold text-white">Account Activation</h1>
      </header>
      
      <div className="flex-1 px-4 pb-6 overflow-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple flex items-center justify-center">
            <i className="fas fa-bolt text-2xl text-white"></i>
          </div>
          <h2 className="text-xl font-orbitron font-bold text-neon-blue mb-1">
            Choose Your Level
          </h2>
          <p className="text-gray-400 text-sm">
            Higher levels unlock greater investment limits
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {activationLevels.map((level) => (
            <div
              key={level.level}
              onClick={() => {
                setSelectedLevel(level.level);
                setActivationFee(level.fee);
              }}
              data-testid={`card-level-${level.level}`}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                selectedLevel === level.level
                  ? 'border-neon-blue bg-neon-blue/10 shadow-lg shadow-neon-blue/20'
                  : 'border-gray-700/50 bg-gray-800/30 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    selectedLevel === level.level 
                      ? 'bg-neon-blue text-white' 
                      : 'bg-gray-700 text-gray-300'
                  }`}>
                    L{level.level}
                  </div>
                  <div>
                    <p className="font-semibold text-white">Level {level.level}</p>
                    <p className="text-xs text-gray-400">
                      Max: {level.maxInvestment} USDT
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-neon-blue">${level.fee}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wide">Fee</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-gray-800/40 rounded-xl p-4 mb-6 border border-gray-700/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <i className="fas fa-info text-yellow-400 text-sm"></i>
            </div>
            <span className="text-yellow-400 font-medium text-sm">How it works</span>
          </div>
          <ul className="space-y-2 text-xs text-gray-400">
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-green-400 mt-0.5"></i>
              <span>Pay activation fee once to unlock investments</span>
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-green-400 mt-0.5"></i>
              <span>Earn 0.3% daily ROI on your investments</span>
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-green-400 mt-0.5"></i>
              <span>Get referral commissions up to 12 levels deep</span>
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-r from-neon-blue/10 to-electric-purple/10 rounded-xl p-4 border border-neon-blue/20 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-xs mb-1">Selected Level</p>
              <p className="text-white font-bold">Level {selectedLevel}</p>
            </div>
            <div className="text-right">
              <p className="text-gray-400 text-xs mb-1">Activation Fee</p>
              <p className="text-2xl font-orbitron font-bold text-neon-blue">${activationFee}</p>
            </div>
          </div>
        </div>

        <Button
          onClick={handleActivate}
          disabled={isActivating}
          className="w-full py-4 text-base"
          data-testid="button-activate"
        >
          {isActivating ? (
            <>
              <i className="fas fa-spinner fa-spin mr-2"></i>
              Processing...
            </>
          ) : (
            <>
              <i className="fas fa-rocket mr-2"></i>
              Activate Now - ${activationFee} USDT
            </>
          )}
        </Button>
        
        <p className="text-center text-gray-500 text-xs mt-4">
          By activating, you agree to the platform terms
        </p>
      </div>
    </div>
  );
}
