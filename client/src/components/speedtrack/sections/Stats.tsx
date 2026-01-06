

import { usePlatformStats } from "@/lib/web3/hooks/usePlatformStats";
import StatCard from "@/components/speedtrack/ui/StatCard";

export default function Stats() {
  const { stats, isLoading } = usePlatformStats();

  if (isLoading && !stats) {
    return (
      <section className="px-4 mb-6">
        <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800">
          <div className="flex items-center justify-center py-4">
            <i className="fas fa-spinner fa-spin text-xl text-neon-blue"></i>
          </div>
        </div>
      </section>
    );
  }

  const activationRate = stats && stats.totalUsers > 0 
    ? (stats.totalActivations / stats.totalUsers) * 100 
    : 0;

  return (
    <section className="px-4 mb-6">
      <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800/80">
        <h3 className="text-center text-sm font-orbitron font-semibold mb-4 text-neon-blue/90">
          Live Platform Stats
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <StatCard 
            value={stats?.totalUsers.toLocaleString() || "0"}
            label="Total Users" 
            color="text-neon-blue"
            progress={activationRate}
          />
          <StatCard 
            value={`$${parseFloat(stats?.totalInvested || '0').toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            label="Total Invested" 
            color="text-electric-purple"
            progress={75}
          />
          <StatCard 
            value={stats?.activePools.toString() || "0"}
            label="Active Pools" 
            color="text-green-400"
            progress={100}
          />
          <StatCard 
            value={stats?.totalActivations.toString() || "0"}
            label="Activations" 
            color="text-yellow-400"
            progress={activationRate}
          />
        </div>

        <div className="flex items-center justify-center gap-4 text-[10px] mt-3 pt-3 border-t border-gray-800/50">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-blue"></div>
            <span className="text-gray-500">Live</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
            <span className="text-gray-500">Real-time</span>
          </div>
        </div>
      </div>
    </section>
  );
}
