import { useEffect, useState } from "react";
import { useLocation } from "wouter";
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
    if (!isConnected) return "Launch App";
    if (!isCorrectChain) return "Switch Network";
    if (isChecking) return "Loading...";
    if (isActivated) return "Open Dashboard";
    return "Get Started";
  };

  const getStatusText = () => {
    if (!isConnected) return "Connect wallet to begin";
    if (!isCorrectChain) return "Switch to BSC Testnet";
    if (isActivated) return `${account?.slice(0, 6)}...${account?.slice(-4)}`;
    return "Ready to activate";
  };

  return (
    <section className="relative min-h-[600px] md:min-h-[700px] flex flex-col justify-center overflow-hidden">
      {/* Deep midnight gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#06080f] via-[#0a0e1a] to-[#111629]"></div>
      
      {/* Animated grid pattern */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(rgba(0, 212, 255, 0.03) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(0, 212, 255, 0.03) 1px, transparent 1px)`,
          backgroundSize: '50px 50px'
        }}></div>
      </div>
      
      {/* Animated speed lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="speed-line w-64 top-[10%] left-0" style={{ animationDelay: '0s' }}></div>
        <div className="speed-line w-48 top-[20%] left-0" style={{ animationDelay: '0.4s' }}></div>
        <div className="speed-line w-72 top-[35%] left-0" style={{ animationDelay: '0.8s' }}></div>
        <div className="speed-line w-56 top-[50%] left-0" style={{ animationDelay: '1.2s' }}></div>
        <div className="speed-line w-40 top-[65%] left-0" style={{ animationDelay: '0.2s' }}></div>
        <div className="speed-line w-52 top-[80%] left-0" style={{ animationDelay: '0.6s' }}></div>
      </div>

      {/* Neon glow orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-neon-blue/8 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[300px] bg-electric-purple/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-neon-blue/5 rounded-full blur-[80px] pointer-events-none"></div>

      {/* Main content */}
      <div className="relative z-10 px-6 py-12 max-w-2xl mx-auto text-center">
        
        {/* HUD-style status badge */}
        <div className="inline-flex items-center gap-3 px-4 py-2 mb-8 rounded-full border border-neon-blue/30 bg-neon-blue/5 backdrop-blur-sm animate-scale-in">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-neon-blue'} animate-pulse`}></div>
            <span className="text-xs text-gray-400 font-medium">{getStatusText()}</span>
          </div>
          <div className="w-px h-4 bg-gray-700"></div>
          <span className="text-xs text-neon-blue font-medium">BSC Network</span>
        </div>

        {/* Animated logo emblem */}
        <div className="relative mx-auto w-28 h-28 mb-8 animate-float">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue p-[2px] shadow-neon-strong animate-spin-slow">
            <div className="w-full h-full rounded-full bg-[#0a0e1a] flex items-center justify-center">
              <div className="relative">
                <i className="fas fa-tachometer-alt text-4xl text-neon-blue"></i>
                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-400 animate-ping"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Main headline with gradient text */}
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-orbitron font-bold mb-6 leading-tight animate-slide-up">
          <span className="block text-white mb-2">The Future of</span>
          <span className="bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue bg-clip-text text-transparent">
            DeFi Investment
          </span>
        </h1>

        {/* Subheadline */}
        <p className="text-gray-400 text-base md:text-lg mb-8 leading-relaxed max-w-lg mx-auto animate-slide-up" style={{ animationDelay: '0.1s' }}>
          Automated investment pools with instant rewards, complete transparency, and blockchain-powered security.
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <Button 
            onClick={handleAction}
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-bold shadow-neon-strong hover-glow transition-all duration-300"
            data-testid="button-hero-action"
          >
            <i className={`fas ${isConnected ? 'fa-rocket' : 'fa-wallet'} mr-2`}></i>
            {getButtonText()}
          </Button>
          
          <button 
            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-medium border border-gray-700 text-gray-300 hover:border-neon-blue/50 hover:text-neon-blue transition-all duration-300 bg-white/5 backdrop-blur-sm"
          >
            <i className="fas fa-info-circle mr-2"></i>
            Learn More
          </button>
        </div>

        {/* Trust indicators */}
        <div className="flex flex-wrap items-center justify-center gap-6 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-2 text-gray-500">
            <i className="fas fa-shield-alt text-green-400"></i>
            <span className="text-xs">Audited Smart Contracts</span>
          </div>
          <div className="flex items-center gap-2 text-gray-500">
            <i className="fas fa-lock text-neon-blue"></i>
            <span className="text-xs">Non-Custodial</span>
          </div>
          <div className="flex items-center gap-2 text-gray-500">
            <i className="fas fa-bolt text-electric-purple"></i>
            <span className="text-xs">Instant Payouts</span>
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-dark-primary to-transparent pointer-events-none"></div>
    </section>
  );
}
