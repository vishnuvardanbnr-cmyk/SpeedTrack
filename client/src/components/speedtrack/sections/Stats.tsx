import { usePlatformStats } from "@/lib/web3/hooks/usePlatformStats";
import StatCard from "@/components/speedtrack/ui/StatCard";

export default function Stats() {
  const { stats, isLoading } = usePlatformStats();

  if (isLoading && !stats) {
    return (
      <section className="px-4 mb-6">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-center py-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-neon-blue/20 animate-pulse flex items-center justify-center">
                <i className="fas fa-chart-line text-neon-blue"></i>
              </div>
              <span className="text-gray-400 text-sm">Loading live stats...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activationRate = stats && stats.totalUsers > 0 
    ? (stats.totalActivations / stats.totalUsers) * 100 
    : 0;

  return (
    <section className="px-4 mb-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
      <div className="glass-card neon-border rounded-2xl p-4">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
          <h3 className="text-center text-sm font-orbitron font-semibold text-neon-blue glow-text">
            Live Platform Stats
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard 
            value={stats?.totalUsers.toLocaleString() || "0"}
            label="Total Users" 
            color="text-neon-blue"
            progress={activationRate}
            icon="fa-users"
          />
          <StatCard 
            value={`$${parseFloat(stats?.totalInvested || '0').toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            label="Total Invested" 
            color="text-electric-purple"
            progress={75}
            icon="fa-coins"
          />
          <StatCard 
            value={stats?.activePools.toString() || "0"}
            label="Active Pools" 
            color="text-green-400"
            progress={100}
            icon="fa-swimming-pool"
          />
          <StatCard 
            value={stats?.totalActivations.toString() || "0"}
            label="Activations" 
            color="text-yellow-400"
            progress={activationRate}
            icon="fa-rocket"
          />
        </div>

        <div className="flex items-center justify-center gap-6 text-[10px] mt-4 pt-3 border-t border-gray-700/50">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-blue animate-pulse"></div>
            <span className="text-gray-400">Live Data</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
            <span className="text-gray-400">On-Chain</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-electric-purple animate-pulse"></div>
            <span className="text-gray-400">Verified</span>
          </div>
        </div>
      </div>
    </section>
  );
}
