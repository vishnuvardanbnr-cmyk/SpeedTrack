import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { checkAccountActivation } from "@/lib/web3/activation";
import Button from "@/components/speedtrack/ui/Button";

export default function Hero() {
  const [, setLocation] = useLocation();
  const { account, isConnected, isCorrectChain, connect } = useWeb3();
  const [isActivated, setIsActivated] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      if (!account || !isConnected || !isCorrectChain) return;
      
      setIsChecking(true);
      try {
        const activated = await checkAccountActivation(account);
        setIsActivated(activated);
      } catch (error) {
        console.error("Failed to check activation:", error);
      } finally {
        setIsChecking(false);
      }
    }

    checkStatus();
  }, [account, isConnected, isCorrectChain]);

  const handleAction = async () => {
    if (!isConnected) {
      await connect();
    } else if (!isCorrectChain) {
      setLocation('/wallet');
    } else {
      setLocation('/dashboard');
    }
  };

  const getButtonText = () => {
    if (!isConnected) return "Connect Wallet & Start Racing";
    if (!isCorrectChain) return "Switch to BSC Testnet";
    if (isChecking) return "Checking Status...";
    if (isActivated) return "Go to Dashboard";
    return "Activate Account";
  };

  const getStatusText = () => {
    if (!isConnected) return "Connect your wallet to begin";
    if (!isCorrectChain) return "Please switch to BSC Testnet";
    if (isActivated) return `Connected: ${account?.slice(0, 6)}...${account?.slice(-4)}`;
    return "Activation required to start racing";
  };

  return (
    <section className="px-4 py-6 min-h-[420px] flex flex-col justify-center bg-gradient-to-b from-dark-primary via-dark-primary to-gray-900/50">
      <div className="text-center max-w-lg mx-auto">
        <div className="relative mx-auto w-20 h-20 mb-5">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[2px] shadow-lg shadow-neon-blue/30">
            <div className="w-full h-full rounded-full bg-dark-primary flex items-center justify-center">
              <i className="fas fa-tachometer-alt text-2xl text-neon-blue"></i>
            </div>
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-electric-purple flex items-center justify-center shadow-lg shadow-electric-purple/50">
            <span className="text-white text-[10px] font-bold">2X</span>
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl font-orbitron font-bold mb-3 leading-tight">
          <span className="text-neon-blue">Double Your Speed,</span>
          <br />
          <span className="text-electric-purple">Double Your Earnings</span>
        </h1>

        <p className="text-gray-400 text-sm mb-5 leading-relaxed max-w-sm mx-auto">
          Revolutionary 2X Pool system with automated cycles, blockchain transparency, and lightning speed returns.
        </p>

        <div className="w-full max-w-[280px] mx-auto mb-4">
          <Button 
            onClick={handleAction}
            className="w-full py-3 rounded-xl text-sm font-semibold shadow-lg shadow-neon-blue/20"
            data-testid="button-hero-action"
          >
            <i className={`fas ${isConnected ? (isActivated ? 'fa-tachometer-alt' : 'fa-user-check') : 'fa-wallet'} mr-2`}></i>
            {getButtonText()}
          </Button>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs">
          <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-400' : 'bg-yellow-400'}`}></div>
          <span className={isConnected ? 'text-green-400' : 'text-gray-500'} data-testid="text-connection-status">
            {getStatusText()}
          </span>
        </div>
      </div>
    </section>
  );
}
