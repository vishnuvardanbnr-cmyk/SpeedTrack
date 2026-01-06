export default function HowItWorks() {
  const steps = [
    {
      number: 1,
      title: "Connect Your Wallet",
      description: "Link your MetaMask, Trust Wallet, or any Web3 wallet to get started. No registration required.",
      color: "from-neon-blue to-electric-purple",
      titleColor: "text-neon-blue",
      icon: "fa-wallet",
      badge: "Secure & Anonymous",
      connector: "from-neon-blue to-electric-purple",
    },
    {
      number: 2,
      title: "Choose Investment Amount",
      description: "Select from preset amounts or enter custom value. Minimum investment starts at just $10.",
      color: "from-electric-purple to-neon-blue",
      titleColor: "text-electric-purple",
      amounts: ["$10", "$50", "$100"],
      connector: "from-electric-purple to-green-400",
    },
    {
      number: 3,
      title: "Wait for Pool to Fill",
      description: "Your investment enters the next available pool. Watch real-time progress as the pool fills up.",
      color: "from-green-400 to-emerald-500",
      titleColor: "text-green-400",
      showProgress: true,
      connector: "from-green-400 to-yellow-400",
    },
    {
      number: 4,
      title: "Receive 2X Reward",
      description: "Once the pool completes, receive exactly 2X your investment directly to your wallet instantly.",
      color: "from-yellow-400 to-orange-500",
      titleColor: "text-yellow-400",
      icon: "fa-trophy",
      badge: "Guaranteed Returns",
    },
  ];

  return (
    <section className="px-4 mb-6">
      <div className="text-center mb-4">
        <h2 className="text-lg font-orbitron font-bold mb-1">How It Works</h2>
        <p className="text-gray-500 text-xs">4 simple steps to start earning</p>
      </div>

      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={step.number} className="relative">
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${step.color} flex items-center justify-center font-orbitron font-bold text-dark-primary text-xs shrink-0`}>
                {step.number}
              </div>
              <div className="flex-1">
                <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-800/50">
                  <h3 className={`font-medium text-xs mb-1 ${step.titleColor}`}>
                    {step.title}
                  </h3>
                  <p className="text-[10px] text-gray-500 leading-relaxed">
                    {step.description}
                  </p>
                  
                  {step.icon && step.badge && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <i className={`fas ${step.icon} ${step.titleColor} text-[10px]`}></i>
                      <span className="text-[10px] text-gray-400">{step.badge}</span>
                    </div>
                  )}
                  
                  {step.amounts && (
                    <div className="mt-2 flex items-center gap-2">
                      {step.amounts.map((amount) => (
                        <div key={amount} className="px-1.5 py-0.5 bg-electric-purple/20 text-electric-purple rounded text-[10px]">
                          {amount}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {step.showProgress && (
                    <div className="mt-2 h-1 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full w-3/4 racing-track"></div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {index < steps.length - 1 && (
              <div className={`absolute left-4 top-8 w-0.5 h-4 bg-gradient-to-b ${step.connector}`}></div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
