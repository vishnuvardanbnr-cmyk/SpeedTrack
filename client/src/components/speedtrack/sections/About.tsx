import IconCircle from "@/components/speedtrack/ui/IconCircle";

const features = [
  {
    icon: "fa-bolt",
    title: "Lightning Speed",
    description: "Pool cycles complete in seconds with instant reward distribution.",
    color: "text-neon-blue",
    bgColor: "bg-neon-blue/10",
    borderColor: "border-neon-blue/20"
  },
  {
    icon: "fa-shield-alt",
    title: "Secure & Audited",
    description: "Immutable smart contracts protect every investment.",
    color: "text-electric-purple",
    bgColor: "bg-electric-purple/10",
    borderColor: "border-electric-purple/20"
  },
  {
    icon: "fa-chart-line",
    title: "Optimized Returns",
    description: "Advanced algorithms maximize your earning potential.",
    color: "text-green-400",
    bgColor: "bg-green-400/10",
    borderColor: "border-green-400/20"
  },
  {
    icon: "fa-users",
    title: "Referral Rewards",
    description: "Earn bonus income by growing your network.",
    color: "text-yellow-400",
    bgColor: "bg-yellow-400/10",
    borderColor: "border-yellow-400/20"
  }
];

export default function About() {
  return (
    <section id="features" className="relative px-6 py-16 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark-primary via-[#0a0e1a] to-dark-primary"></div>
      
      {/* Subtle grid */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at center, rgba(0, 212, 255, 0.1) 0%, transparent 70%)`
        }}></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 mb-4 rounded-full border border-electric-purple/30 bg-electric-purple/5">
            <i className="fas fa-flag-checkered text-electric-purple text-sm"></i>
            <span className="text-xs text-electric-purple font-medium">Why SpeedTrack</span>
          </div>
          
          <h2 className="text-2xl md:text-3xl font-orbitron font-bold mb-4">
            <span className="text-white">Built for </span>
            <span className="bg-gradient-to-r from-neon-blue to-electric-purple bg-clip-text text-transparent">Performance</span>
          </h2>
          
          <p className="text-gray-400 text-sm md:text-base max-w-lg mx-auto">
            Experience next-generation DeFi with automated pools, transparent operations, and industry-leading technology.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          {features.map((feature, index) => (
            <div 
              key={feature.title}
              className={`group relative p-6 rounded-2xl border ${feature.borderColor} ${feature.bgColor} backdrop-blur-sm hover:scale-[1.02] transition-all duration-300`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Glow effect on hover */}
              <div className={`absolute inset-0 rounded-2xl ${feature.bgColor} opacity-0 group-hover:opacity-50 blur-xl transition-opacity duration-300`}></div>
              
              <div className="relative z-10">
                <div className={`w-12 h-12 rounded-xl ${feature.bgColor} flex items-center justify-center mb-4`}>
                  <i className={`fas ${feature.icon} ${feature.color} text-xl`}></i>
                </div>
                
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Stats ribbon */}
        <div className="mt-12 p-6 rounded-2xl border border-gray-800 bg-gray-900/50 backdrop-blur-sm">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-2xl md:text-3xl font-orbitron font-bold text-neon-blue mb-1">100%</div>
              <div className="text-xs text-gray-500">Transparent</div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-orbitron font-bold text-electric-purple mb-1">24/7</div>
              <div className="text-xs text-gray-500">Automated</div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-orbitron font-bold text-green-400 mb-1">Instant</div>
              <div className="text-xs text-gray-500">Payouts</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
