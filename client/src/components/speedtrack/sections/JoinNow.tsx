import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { useState, useEffect } from "react";
import IconCircle from "@/components/speedtrack/ui/IconCircle";
import Button from "@/components/speedtrack/ui/Button";

export default function JoinNow() {
  const [, setLocation] = useLocation();
  const { isConnected, connect, account } = useWeb3();
  const [userStatus, setUserStatus] = useState<'unknown' | 'new' | 'registered' | 'activated'>('unknown');

  useEffect(() => {
    async function checkStatus() {
      if (!account || !isConnected) {
        setUserStatus('new');
        return;
      }

      try {
        const { checkAccountActivation, isUserRegistered } = await import('@/lib/web3/activation');
        
        const isRegistered = await isUserRegistered(account);
        if (!isRegistered) {
          setUserStatus('new');
          return;
        }
        
        const isActivated = await checkAccountActivation(account);
        if (isActivated) {
          setUserStatus('activated');
          return;
        }

        setUserStatus('registered');
      } catch (error) {
        console.error('Error checking user status:', error);
        setUserStatus('new');
      }
    }

    checkStatus();
  }, [account, isConnected]);

  const handleJoin = async () => {
    if (!isConnected) {
      await connect();
    } else if (userStatus === 'new') {
      setLocation('/?register=true');
    } else if (userStatus === 'registered') {
      setLocation('/activate');
    } else if (userStatus === 'activated') {
      setLocation('/dashboard');
    } else {
      setLocation('/?register=true');
    }
  };

  const features = [
    { icon: "fa-check", text: "No Lock-in Period" },
    { icon: "fa-check", text: "Instant Payouts" },
    { icon: "fa-check", text: "100% Transparent" },
    { icon: "fa-check", text: "24/7 Active" },
  ];

  const getButtonText = () => {
    if (!isConnected) return "Connect Wallet to Start";
    switch (userStatus) {
      case 'new': return "Register Now";
      case 'registered': return "Activate Account";
      case 'activated': return "Go to Dashboard";
      default: return "Join Now";
    }
  };

  const getButtonIcon = () => {
    if (!isConnected) return "fa-wallet";
    switch (userStatus) {
      case 'new': return "fa-user-plus";
      case 'registered': return "fa-bolt";
      case 'activated': return "fa-tachometer-alt";
      default: return "fa-rocket";
    }
  };

  return (
    <section className="px-4 mb-6 pb-4">
      <div className="bg-gradient-to-br from-neon-blue/10 via-electric-purple/10 to-green-400/10 rounded-2xl p-4 border border-neon-blue/20">
        <div className="text-center">
          <IconCircle size="lg" className="mx-auto mb-3">
            <i className="fas fa-rocket text-xl text-neon-blue"></i>
          </IconCircle>

          <h2 className="text-lg font-orbitron font-bold mb-2">Start Your Journey</h2>
          <p className="text-gray-400 text-xs mb-4 max-w-xs mx-auto">
            Join thousands of investors earning through transparent blockchain technology.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mb-4">
            {features.map((feature) => (
              <div key={feature.text} className="flex items-center gap-1">
                <i className={`fas ${feature.icon} text-green-400 text-[10px]`}></i>
                <span className="text-[10px] text-gray-400">{feature.text}</span>
              </div>
            ))}
          </div>

          <Button 
            onClick={handleJoin}
            className="w-full max-w-[240px] py-3 rounded-xl text-sm font-semibold shadow-lg shadow-neon-blue/20"
            data-testid="button-join-now"
          >
            <i className={`fas ${getButtonIcon()} mr-2`}></i>
            {getButtonText()}
          </Button>

          <p className="text-gray-600 text-[10px] mt-3">
            Secured by BSC Testnet blockchain
          </p>
        </div>
      </div>
    </section>
  );
}
