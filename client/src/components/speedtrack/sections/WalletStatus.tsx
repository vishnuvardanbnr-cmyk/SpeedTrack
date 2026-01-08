import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getVirtualBalance } from "@/lib/web3/virtualWallet";

export default function WalletStatus() {
  const { account, balances, isConnected, isCorrectChain } = useWeb3();
  const [virtualBalance, setVirtualBalance] = useState("0");

  useEffect(() => {
    async function fetchVirtualBalance() {
      if (!account || !isConnected) return;
      try {
        const vBalance = await getVirtualBalance(account);
        setVirtualBalance(vBalance);
      } catch (error) {
        console.error('Error fetching virtual balance:', error);
      }
    }

    fetchVirtualBalance();
    const interval = setInterval(fetchVirtualBalance, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected]);

  if (!isConnected || !isCorrectChain) {
    return (
      <section className="px-4 mb-6">
        <div className="relative p-4 rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-yellow-500/10 to-transparent overflow-hidden animate-slide-up">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/10 rounded-full blur-2xl"></div>
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center animate-pulse border border-yellow-500/30">
                <i className="fas fa-exclamation-triangle text-yellow-400 text-xl"></i>
              </div>
              <div>
                <p className="font-semibold text-yellow-400">Wallet Not Connected</p>
                <p className="text-xs text-gray-500">Please connect your wallet to continue</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 mb-6">
      <div className="relative p-4 rounded-2xl border border-green-500/20 bg-gradient-to-r from-green-500/10 via-transparent to-transparent overflow-hidden animate-slide-up">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-neon-blue/5 rounded-full blur-2xl"></div>
        
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Wallet icon with status ring */}
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-600/20 flex items-center justify-center border border-green-500/30">
                <i className="fas fa-wallet text-green-400 text-xl"></i>
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center border-2 border-[#0a0e1a]">
                <i className="fas fa-check text-[#0a0e1a] text-[8px]"></i>
              </div>
            </div>
            
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-green-400">Connected</p>
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
              </div>
              <p className="text-xs text-gray-500 font-mono">
                {account?.slice(0, 6)}...{account?.slice(-4)}
              </p>
            </div>
          </div>
          
          {/* Balances */}
          <div className="text-right">
            <div className="flex items-center justify-end gap-2 mb-1">
              <div className="text-sm font-bold text-white">{parseFloat(balances.bnb || '0').toFixed(4)}</div>
              <div className="text-[10px] text-yellow-500 font-medium px-1.5 py-0.5 rounded bg-yellow-500/10">BNB</div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <div className="text-sm font-medium text-green-400">
                {(() => {
                  const val = parseFloat(virtualBalance || '0');
                  if (val >= 1000000) return `$${(val / 1000000).toFixed(2)}M`;
                  if (val >= 1000) return `$${(val / 1000).toFixed(2)}K`;
                  return `$${val.toFixed(2)}`;
                })()}
              </div>
              <div className="text-[10px] text-green-400 font-medium px-1.5 py-0.5 rounded bg-green-500/10">Wallet</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
