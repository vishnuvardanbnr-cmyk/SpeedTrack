export default function PoolFlow() {
  return (
    <section className="px-4 mb-6">
      <div className="bg-gray-900/50 rounded-2xl p-4 border border-gray-800/80">
        <h3 className="text-center text-sm font-orbitron font-semibold mb-4 text-gray-300">
          2X Pool Flow
        </h3>

        <div className="relative">
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-neon-blue/20 flex items-center justify-center">
                  <i className="fas fa-user text-neon-blue text-xs"></i>
                </div>
                <div>
                  <p className="font-medium text-xs">Your Investment</p>
                  <p className="text-[10px] text-gray-500">Entry Level</p>
                </div>
              </div>
              <div className="text-neon-blue font-orbitron font-bold text-sm">$100</div>
            </div>

            <div className="flex justify-center">
              <div className="w-0.5 h-5 bg-gradient-to-b from-neon-blue to-electric-purple"></div>
            </div>

            <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-electric-purple/20 flex items-center justify-center">
                  <i className="fas fa-layer-group text-electric-purple text-xs"></i>
                </div>
                <div>
                  <p className="font-medium text-xs">Pool Processing</p>
                  <p className="text-[10px] text-gray-500">Smart Contract</p>
                </div>
              </div>
              <div className="text-electric-purple font-orbitron font-bold text-sm">2X</div>
            </div>

            <div className="flex justify-center">
              <div className="w-0.5 h-5 bg-gradient-to-b from-electric-purple to-green-400"></div>
            </div>

            <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-green-400/20 flex items-center justify-center">
                  <i className="fas fa-coins text-green-400 text-xs"></i>
                </div>
                <div>
                  <p className="font-medium text-xs">Your Reward</p>
                  <p className="text-[10px] text-gray-500">Instant Payout</p>
                </div>
              </div>
              <div className="text-green-400 font-orbitron font-bold text-sm">$200</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
