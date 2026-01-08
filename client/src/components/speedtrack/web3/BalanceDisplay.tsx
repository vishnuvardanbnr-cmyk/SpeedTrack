

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getVirtualBalance } from "@/lib/web3/virtualWallet";

interface BalanceDisplayProps {
  showAll?: boolean;
  className?: string;
}

export default function BalanceDisplay({ showAll = false, className = "" }: BalanceDisplayProps) {
  const { balances, isConnected, isCorrectChain, account } = useWeb3();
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
    return null;
  }

  const formatBalance = (value: string | number) => {
    const val = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(val)) return '0';
    if (val >= 1000000) return `${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(2)}K`;
    return val.toFixed(2);
  };

  if (showAll) {
    return (
      <div className={`grid grid-cols-3 gap-4 ${className}`}>
        <div className="text-center p-3 bg-gray-800/50 rounded-xl">
          <p className="text-xs text-gray-400 mb-1">Wallet</p>
          <p className="font-bold text-green-400 text-sm">${formatBalance(virtualBalance)}</p>
        </div>
        <div className="text-center p-3 bg-gray-800/50 rounded-xl">
          <p className="text-xs text-gray-400 mb-1">USDT</p>
          <p className="font-bold text-yellow-400 text-sm">{formatBalance(balances.usdt || '0')}</p>
        </div>
        <div className="text-center p-3 bg-gray-800/50 rounded-xl">
          <p className="text-xs text-gray-400 mb-1">ST</p>
          <p className="font-bold text-neon-blue text-sm">{formatBalance(balances.st || '0')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-4 text-sm ${className}`}>
      <a href="/funds" className="flex items-center space-x-1 hover:opacity-80 transition-opacity">
        <span className="text-gray-400">Wallet:</span>
        <span className="text-green-400 font-semibold">${formatBalance(virtualBalance)}</span>
      </a>
      <div className="flex items-center space-x-1">
        <span className="text-gray-400">ST:</span>
        <span className="text-neon-blue font-semibold">{formatBalance(balances.st || '0')}</span>
      </div>
    </div>
  );
}
