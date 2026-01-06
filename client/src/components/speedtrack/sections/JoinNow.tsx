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
    { icon: "fa-check", text: "24/7 Support" },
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
    <section className="px-4 mb-8">
      <div className="bg-gradient-to-br from-neon-blue/20 via-electric-purple/20 to-green-400/20 rounded-3xl p-6 border border-neon-blue/30">
        <div className="text-center">
          <IconCircle size="xl" className="mx-auto mb-6">
            <i className="fas fa-rocket text-3xl text-neon-blue animate-pulse-custom"></i>
          </IconCircle>

          <h2 className="text-2xl font-orbitron font-bold mb-4">Ready to Start Racing?</h2>
          <p className="text-gray-300 text-sm mb-6 leading-relaxed">
            Join thousands of racers already earning 2X returns through our transparent blockchain system.
          </p>

          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-center space-x-4 text-sm flex-wrap gap-2">
              {features.slice(0, 2).map((feature) => (
                <div key={feature.text} className="flex items-center space-x-2">
                  <i className={`fas ${feature.icon} text-green-400`}></i>
                  <span>{feature.text}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center space-x-4 text-sm flex-wrap gap-2">
              {features.slice(2).map((feature) => (
                <div key={feature.text} className="flex items-center space-x-2">
                  <i className={`fas ${feature.icon} text-green-400`}></i>
                  <span>{feature.text}</span>
                </div>
              ))}
            </div>
          </div>

          <Button 
            onClick={handleJoin}
            className="w-full max-w-xs py-4 rounded-2xl text-lg"
            data-testid="button-join-now"
          >
            <i className={`fas ${getButtonIcon()} mr-2`}></i>
            {getButtonText()}
          </Button>

          <p className="text-gray-500 text-xs mt-4">
            Secured by BSC Testnet blockchain technology
          </p>
        </div>
      </div>
    </section>
  );
}
