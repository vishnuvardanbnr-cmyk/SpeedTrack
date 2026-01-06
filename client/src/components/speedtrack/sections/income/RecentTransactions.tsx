

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getRecentActions, formatActionType, formatTimestamp } from "@/lib/web3/transactions";

interface RecentTransactionsProps {
  filterDate: string;
}

export default function RecentTransactions({ filterDate }: RecentTransactionsProps) {
  const { account, isConnected, isCorrectChain } = useWeb3();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchTransactions() {
      if (!account || !isConnected || !isCorrectChain) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const actions = await getRecentActions(account, 10);
        setTransactions(actions);
      } catch (error) {
        console.error('Error fetching transactions:', error);
        setTransactions([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTransactions();
    const interval = setInterval(fetchTransactions, 60000);
    return () => clearInterval(interval);
  }, [account, isConnected, isCorrectChain, filterDate]);

  if (!isConnected) return null;

  return (
    <section className="px-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-orbitron font-bold text-white">Recent Transactions</h3>
        <button 
          onClick={() => window.location.href = '/transactions'}
          className="text-neon-blue text-xs font-medium"
          data-testid="button-view-all-transactions"
        >
          View All <i className="fas fa-arrow-right ml-1 text-[10px]"></i>
        </button>
      </div>

      {isLoading ? (
        <div className="bg-gray-900/60 rounded-xl p-6 border border-gray-800 text-center">
          <i className="fas fa-spinner fa-spin text-neon-blue text-xl mb-2"></i>
          <p className="text-xs text-gray-400">Loading...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="bg-gray-900/60 rounded-xl p-6 border border-gray-800 text-center">
          <i className="fas fa-receipt text-gray-600 text-2xl mb-2"></i>
          <p className="text-xs text-gray-400">No transactions yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((tx, index) => {
            const style = formatActionType(tx.action);
            return (
              <div
                key={`tx-${index}`}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg bg-gray-800 flex items-center justify-center`}>
                    <i className={`fas ${style.icon} ${style.color} text-sm`}></i>
                  </div>
                  <div>
                    <p className="font-medium text-sm text-white">{style.title}</p>
                    <p className="text-[10px] text-gray-500">{formatTimestamp(tx.timestamp)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${style.color}`}>
                    {parseFloat(tx.amount) > 0 ? `+${parseFloat(tx.amount).toFixed(2)}` : '0.00'} {tx.action === 'ST_REWARD' ? 'ST' : 'USDT'}
                  </p>
                  {tx.poolIndex > 0 && (
                    <p className="text-[10px] text-gray-500">Pool #{tx.poolIndex}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
