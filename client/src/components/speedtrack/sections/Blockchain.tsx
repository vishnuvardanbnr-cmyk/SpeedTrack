import IconCircle from "@/components/speedtrack/ui/IconCircle";

export default function Blockchain() {
  return (
    <section className="px-4 mb-6">
      <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800/80">
        <div className="text-center mb-4">
          <IconCircle size="lg" gradient="from-electric-purple to-neon-blue" className="mx-auto mb-3">
            <i className="fas fa-cube text-xl text-electric-purple"></i>
          </IconCircle>
          <h2 className="text-lg font-orbitron font-bold">Blockchain Transparency</h2>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-3">
            <div className="w-8 h-8 rounded-lg bg-neon-blue/20 flex items-center justify-center shrink-0">
              <i className="fas fa-eye text-neon-blue text-xs"></i>
            </div>
            <div>
              <h3 className="font-medium text-xs">100% Transparent</h3>
              <p className="text-[10px] text-gray-500">Every transaction publicly verifiable</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-3">
            <div className="w-8 h-8 rounded-lg bg-electric-purple/20 flex items-center justify-center shrink-0">
              <i className="fas fa-lock text-electric-purple text-xs"></i>
            </div>
            <div>
              <h3 className="font-medium text-xs">Immutable Contracts</h3>
              <p className="text-[10px] text-gray-500">Code ensures permanent fairness</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-3">
            <div className="w-8 h-8 rounded-lg bg-green-400/20 flex items-center justify-center shrink-0">
              <i className="fas fa-check-double text-green-400 text-xs"></i>
            </div>
            <div>
              <h3 className="font-medium text-xs">Automated Execution</h3>
              <p className="text-[10px] text-gray-500">Pure algorithmic fairness</p>
            </div>
          </div>
        </div>

        <div className="mt-3 p-3 bg-gradient-to-r from-neon-blue/5 to-electric-purple/5 rounded-lg border border-gray-800/50">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-xs">Contract Address</p>
              <p className="text-[10px] text-gray-500 font-mono truncate">0x742d35Cc6123C38fd14dF1...</p>
            </div>
            <button className="px-2 py-1 bg-neon-blue/20 text-neon-blue rounded text-[10px] shrink-0">
              Verify
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
