import { useWeb3 } from "@/lib/web3/Web3Context";

export default function WalletStatus() {
  const { account, balances, isConnected, isCorrectChain } = useWeb3();

  if (!isConnected || !isCorrectChain) {
    return (
      <section className="px-4 mb-6">
        <div className="glass-card rounded-2xl p-4 border border-yellow-500/30 animate-slide-up">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-yellow-500/20 flex items-center justify-center animate-pulse">
                <i className="fas fa-exclamation-triangle text-yellow-400 text-xl"></i>
              </div>
              <div>
                <p className="font-semibold text-yellow-400">Wallet Not Connected</p>
                <p className="text-xs text-gray-400">Please connect your wallet to continue</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 mb-6">
      <div className="glass-card neon-border rounded-2xl p-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative w-12 h-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-400 p-[2px] shadow-lg shadow-green-500/30">
              <div className="w-full h-full rounded-full bg-dark-primary flex items-center justify-center">
                <i className="fas fa-wallet text-green-400 text-xl"></i>
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                <i className="fas fa-check text-dark-primary text-[8px]"></i>
              </div>
            </div>
            <div>
              <p className="font-semibold text-green-400">Wallet Connected</p>
              <p className="text-xs text-gray-400 font-mono">
                {account?.slice(0, 6)}...{account?.slice(-4)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5 mb-0.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
              <p className="text-sm font-bold text-white">{parseFloat(balances.bnb || '0').toFixed(4)} BNB</p>
            </div>
            <p className="text-xs text-electric-purple font-medium">
              {(() => {
                const val = parseFloat(balances.usdt || '0');
                if (val >= 1000000) return `${(val / 1000000).toFixed(2)}M`;
                if (val >= 1000) return `${(val / 1000).toFixed(2)}K`;
                return val.toFixed(2);
              })()} USDT
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
