import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { useState, useEffect } from "react";
import Button from "@/components/speedtrack/ui/Button";

export default function JoinNow() {
  const [, setLocation] = useLocation();
  const { isConnected, connect, account } = useWeb3();
  const [userStatus, setUserStatus] = useState<'unknown' | 'new' | 'registered' | 'activated'>('unknown');
  const [currentStep, setCurrentStep] = useState(1);

  useEffect(() => {
    async function checkStatus() {
      if (!account || !isConnected) {
        setUserStatus('new');
        setCurrentStep(1);
        return;
      }

      try {
        const { checkAccountActivation, isUserRegistered } = await import('@/lib/web3/activation');
        
        const isRegistered = await isUserRegistered(account);
        if (!isRegistered) {
          setUserStatus('new');
          setCurrentStep(2);
          return;
        }
        
        const isActivated = await checkAccountActivation(account);
        if (isActivated) {
          setUserStatus('activated');
          setCurrentStep(4);
          return;
        }

        setUserStatus('registered');
        setCurrentStep(3);
      } catch (error) {
        console.error('Error checking user status:', error);
        setUserStatus('new');
        setCurrentStep(1);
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

  const steps = [
    { num: 1, label: "Connect", icon: "fa-wallet" },
    { num: 2, label: "Register", icon: "fa-user-plus" },
    { num: 3, label: "Activate", icon: "fa-bolt" },
    { num: 4, label: "Earn", icon: "fa-coins" }
  ];

  const getButtonText = () => {
    if (!isConnected) return "Connect Wallet";
    switch (userStatus) {
      case 'new': return "Register Now";
      case 'registered': return "Activate Account";
      case 'activated': return "Go to Dashboard";
      default: return "Get Started";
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
    <section className="relative px-6 py-16 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark-primary via-[#0a0e1a] to-[#06080f]"></div>
      
      {/* Glow effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-neon-blue/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="relative z-10 max-w-xl mx-auto">
        {/* Main card */}
        <div className="relative p-8 rounded-3xl border border-neon-blue/20 bg-gradient-to-b from-neon-blue/5 to-transparent backdrop-blur-sm">
          {/* Corner accents */}
          <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-neon-blue/30 rounded-tl-3xl"></div>
          <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-electric-purple/30 rounded-br-3xl"></div>

          <div className="text-center">
            {/* Icon */}
            <div className="relative mx-auto w-20 h-20 mb-6">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[2px]">
                <div className="w-full h-full rounded-full bg-[#0a0e1a] flex items-center justify-center">
                  <i className="fas fa-rocket text-3xl text-neon-blue"></i>
                </div>
              </div>
            </div>

            <h2 className="text-2xl md:text-3xl font-orbitron font-bold mb-3">
              <span className="text-white">Ready to </span>
              <span className="text-neon-blue">Begin?</span>
            </h2>
            
            <p className="text-gray-400 text-sm mb-8 max-w-sm mx-auto">
              Join thousands of investors already earning through our transparent blockchain platform.
            </p>

            {/* Progress steps */}
            <div className="flex items-center justify-between mb-8 px-4">
              {steps.map((step, index) => (
                <div key={step.num} className="flex items-center">
                  <div className={`flex flex-col items-center ${step.num <= currentStep ? 'opacity-100' : 'opacity-40'}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all duration-300 ${
                      step.num < currentStep 
                        ? 'bg-green-500 text-white' 
                        : step.num === currentStep 
                          ? 'bg-neon-blue text-dark-primary' 
                          : 'bg-gray-800 text-gray-500'
                    }`}>
                      {step.num < currentStep ? (
                        <i className="fas fa-check text-sm"></i>
                      ) : (
                        <i className={`fas ${step.icon} text-sm`}></i>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-500">{step.label}</span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-8 h-0.5 mx-1 -mt-5 ${step.num < currentStep ? 'bg-green-500' : 'bg-gray-800'}`}></div>
                  )}
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <Button 
              onClick={handleJoin}
              className="w-full max-w-xs py-4 rounded-xl text-base font-bold shadow-neon-strong hover-glow transition-all duration-300"
              data-testid="button-join-now"
            >
              <i className={`fas ${getButtonIcon()} mr-2`}></i>
              {getButtonText()}
            </Button>

            {/* Security note */}
            <div className="flex items-center justify-center gap-2 mt-6 text-gray-600">
              <i className="fas fa-lock text-[10px]"></i>
              <span className="text-[10px]">Secured by BSC blockchain technology</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
