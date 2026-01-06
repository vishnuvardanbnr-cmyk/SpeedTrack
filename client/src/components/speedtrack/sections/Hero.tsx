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
    <section className="relative px-4 py-8 min-h-[450px] flex flex-col justify-center overflow-hidden bg-racing-gradient">
      {/* Animated speed lines background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="speed-line w-48 top-[15%] left-0" style={{ animationDelay: '0s' }}></div>
        <div className="speed-line w-32 top-[25%] left-0" style={{ animationDelay: '0.3s' }}></div>
        <div className="speed-line w-56 top-[40%] left-0" style={{ animationDelay: '0.6s' }}></div>
        <div className="speed-line w-40 top-[55%] left-0" style={{ animationDelay: '0.9s' }}></div>
        <div className="speed-line w-36 top-[70%] left-0" style={{ animationDelay: '1.2s' }}></div>
        <div className="speed-line w-44 top-[85%] left-0" style={{ animationDelay: '0.2s' }}></div>
      </div>

      {/* Ambient glow effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-neon-blue/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-1/4 w-[300px] h-[200px] bg-electric-purple/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 text-center max-w-lg mx-auto">
        {/* Animated logo icon */}
        <div className="relative mx-auto w-24 h-24 mb-6 animate-float">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[3px] shadow-neon-strong animate-pulse-glow">
            <div className="w-full h-full rounded-full bg-dark-primary flex items-center justify-center">
              <i className="fas fa-tachometer-alt text-3xl text-neon-blue glow-text"></i>
            </div>
          </div>
          <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-gradient-to-r from-electric-purple to-pink-500 flex items-center justify-center shadow-lg shadow-electric-purple/50 animate-bounce">
            <span className="text-white text-xs font-bold">2X</span>
          </div>
        </div>

        {/* Animated headline */}
        <h1 className="text-2xl md:text-4xl font-orbitron font-bold mb-4 leading-tight animate-slide-up">
          <span className="text-neon-blue glow-text">Double Your Speed,</span>
          <br />
          <span className="text-electric-purple glow-text-purple">Double Your Earnings</span>
        </h1>

        <p className="text-gray-300 text-sm md:text-base mb-6 leading-relaxed max-w-md mx-auto animate-slide-up" style={{ animationDelay: '0.1s' }}>
          Revolutionary 2X Pool system with automated cycles, blockchain transparency, and lightning speed returns.
        </p>

        {/* CTA Button with glow effect */}
        <div className="w-full max-w-[300px] mx-auto mb-5 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <Button 
            onClick={handleAction}
            className="w-full py-4 rounded-xl text-sm font-bold shadow-neon-strong hover-glow transition-all duration-300"
            data-testid="button-hero-action"
          >
            <i className={`fas ${isConnected ? (isActivated ? 'fa-tachometer-alt' : 'fa-user-check') : 'fa-wallet'} mr-2`}></i>
            {getButtonText()}
          </Button>
        </div>

        {/* Status indicator with glass effect */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel animate-scale-in" style={{ animationDelay: '0.3s' }}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`}></div>
          <span className={`text-xs ${isConnected ? 'text-green-400' : 'text-gray-400'}`} data-testid="text-connection-status">
            {getStatusText()}
          </span>
        </div>

        {/* Quick stats preview */}
        <div className="mt-8 grid grid-cols-3 gap-3 animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <div className="glass-card rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-neon-blue">2X</p>
            <p className="text-[10px] text-gray-400">Returns</p>
          </div>
          <div className="glass-card rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-electric-purple">10%</p>
            <p className="text-[10px] text-gray-400">ST Rewards</p>
          </div>
          <div className="glass-card rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-green-400">24/7</p>
            <p className="text-[10px] text-gray-400">Automated</p>
          </div>
        </div>
      </div>
    </section>
  );
}
