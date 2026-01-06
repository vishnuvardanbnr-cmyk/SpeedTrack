

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { ethers } from "ethers";
import { getSpeedTrackReadOnly } from "@/lib/web3/contracts";
import { USDT_DECIMALS } from "@/lib/web3/config";
import { getRecentSTTransfers, STTokenTransfer } from "@/lib/web3/rewards";

interface RecentTransactionsProps {
  filterDate: string;
}

interface Transaction {
  type: string;
  title: string;
  amount: string;
  timestamp: number;
  icon: string;
  color: string;
  poolIndex?: number;
  fromUser?: string;
  blockNumber: number;
}

type ViewMode = 'all' | 'st_tokens';

export default function RecentTransactions({ filterDate }: RecentTransactionsProps) {
  const { account, isConnected, isCorrectChain } = useWeb3();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stTransfers, setSTTransfers] = useState<STTokenTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('all');

  useEffect(() => {
    async function fetchTransactions() {
      if (!account || !isConnected || !isCorrectChain) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        
        // Try using the new getRecentActions function first (more efficient)
        const { getFormattedRecentActions } = await import('@/lib/web3/userActivity');
        const recentActions = await getFormattedRecentActions(account);
        
        if (recentActions.length > 0) {
          const formattedTransactions: Transaction[] = recentActions.map((action, index) => {
            let icon = 'fa-exchange-alt';
            let color = 'text-gray-400';
            let title = action.action;
            
            if (action.action === 'INVEST' || action.action.includes('Investment')) {
              icon = 'fa-arrow-up';
              color = 'text-blue-400';
              title = 'Pool Investment';
            } else if (action.action === 'ROI_CLAIM' || action.action.includes('ROI')) {
              icon = 'fa-coins';
              color = 'text-green-400';
              title = 'ROI Claimed';
            } else if (action.action === 'LEVEL_INCOME' || action.action.includes('Level')) {
              icon = 'fa-users';
              color = 'text-purple-400';
              title = 'Level Income';
            } else if (action.action === 'CAPITAL_RETURN' || action.action.includes('Capital')) {
              icon = 'fa-undo';
              color = 'text-yellow-400';
              title = 'Capital Returned';
            } else if (action.action === 'ST_REWARD' || action.action.includes('ST')) {
              icon = 'fa-gift';
              color = 'text-pink-400';
              title = 'ST Token Reward';
            } else if (action.action === 'ACTIVATION' || action.action.includes('Activation')) {
              icon = 'fa-check-circle';
              color = 'text-green-400';
              title = 'Account Activated';
            }
            
            return {
              type: action.action.toLowerCase().replace(/\s+/g, '_'),
              title,
              amount: action.amount,
              timestamp: action.timestamp,
              icon,
              color,
              poolIndex: parseInt(action.poolIndex) || undefined,
              fromUser: action.fromUser !== ethers.ZeroAddress ? action.fromUser : undefined,
              blockNumber: action.timestamp // Use timestamp as fallback
            };
          });
          
          setTransactions(formattedTransactions);
          setIsLoading(false);
          return;
        }
        
        // Fallback to event querying if getRecentActions returns nothing
        const speedTrack = await getSpeedTrackReadOnly();
        
        // Fetch all events in parallel for better performance
        const [investEvents, roiEvents, levelIncomeEvents, capitalEvents, stEvents, activationEvents] = await Promise.all([
          speedTrack.queryFilter(speedTrack.filters.InvestmentMade(account)).catch(() => []),
          speedTrack.queryFilter(speedTrack.filters.ROIClaimed(account)).catch(() => []),
          speedTrack.queryFilter(speedTrack.filters.LevelIncomeReceived(account)).catch(() => []),
          speedTrack.queryFilter(speedTrack.filters.CapitalReturned(account)).catch(() => []),
          speedTrack.queryFilter(speedTrack.filters.STTokensReceived(account)).catch(() => []),
          speedTrack.queryFilter(speedTrack.filters.AccountActivated(account)).catch(() => [])
        ]);

        const allTransactions: Transaction[] = [];
        const now = Math.floor(Date.now() / 1000);

        // Process investment events
        investEvents.forEach((event, index) => {
          const eventLog = event as ethers.EventLog;
          allTransactions.push({
            type: 'investment',
            title: 'Pool Investment',
            amount: ethers.formatUnits(eventLog.args?.amount || 0, USDT_DECIMALS),
            timestamp: now - (investEvents.length - index) * 3600,
            icon: 'fa-arrow-up',
            color: 'text-blue-400',
            poolIndex: Number(eventLog.args?.poolIndex || 0),
            blockNumber: event.blockNumber
          });
        });

        // Process ROI events
        roiEvents.forEach((event, index) => {
          const eventLog = event as ethers.EventLog;
          allTransactions.push({
            type: 'roi_claim',
            title: 'ROI Claimed',
            amount: ethers.formatUnits(eventLog.args?.amount || 0, USDT_DECIMALS),
            timestamp: now - (roiEvents.length - index) * 3600,
            icon: 'fa-coins',
            color: 'text-green-400',
            blockNumber: event.blockNumber
          });
        });

        // Process level income events
        levelIncomeEvents.forEach((event, index) => {
          const eventLog = event as ethers.EventLog;
          allTransactions.push({
            type: 'level_income',
            title: 'Level Income',
            amount: ethers.formatUnits(eventLog.args?.amount || 0, USDT_DECIMALS),
            timestamp: now - (levelIncomeEvents.length - index) * 3600,
            icon: 'fa-users',
            color: 'text-purple-400',
            fromUser: eventLog.args?.fromUser,
            blockNumber: event.blockNumber
          });
        });

        // Process capital events
        capitalEvents.forEach((event, index) => {
          const eventLog = event as ethers.EventLog;
          allTransactions.push({
            type: 'capital_return',
            title: 'Capital Returned',
            amount: ethers.formatUnits(eventLog.args?.amount || 0, USDT_DECIMALS),
            timestamp: now - (capitalEvents.length - index) * 3600,
            icon: 'fa-undo',
            color: 'text-yellow-400',
            poolIndex: Number(eventLog.args?.poolIndex || 0),
            blockNumber: event.blockNumber
          });
        });

        // Process ST token events
        stEvents.forEach((event, index) => {
          const eventLog = event as ethers.EventLog;
          allTransactions.push({
            type: 'st_reward',
            title: 'ST Token Reward',
            amount: ethers.formatUnits(eventLog.args?.usdtAmount || 0, USDT_DECIMALS),
            timestamp: now - (stEvents.length - index) * 3600,
            icon: 'fa-gift',
            color: 'text-pink-400',
            poolIndex: Number(eventLog.args?.poolIndex || 0),
            blockNumber: event.blockNumber
          });
        });

        // Process activation events
        activationEvents.forEach((event, index) => {
          allTransactions.push({
            type: 'activation',
            title: 'Account Activated',
            amount: '0',
            timestamp: now - (activationEvents.length - index) * 3600,
            icon: 'fa-check-circle',
            color: 'text-green-400',
            blockNumber: event.blockNumber
          });
        });

        // Sort by block number (most recent first) and take last 10
        allTransactions.sort((a, b) => b.blockNumber - a.blockNumber);
        setTransactions(allTransactions.slice(0, 10));
      } catch (error) {
        console.error('Error fetching transactions:', error);
        setTransactions([]);
      } finally {
        setIsLoading(false);
      }
    }

    async function fetchSTTransfers() {
      if (!account || !isConnected || !isCorrectChain) return;
      
      try {
        const transfers = await getRecentSTTransfers(account, 10);
        setSTTransfers(transfers);
      } catch (error) {
        console.error('Error fetching ST transfers:', error);
        setSTTransfers([]);
      }
    }

    fetchTransactions();
    fetchSTTransfers();
    const interval = setInterval(() => {
      fetchTransactions();
      fetchSTTransfers();
    }, 60000);
    return () => clearInterval(interval);
  }, [account, isConnected, isCorrectChain, filterDate]);

  function formatTimestamp(timestamp: number): string {
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  }

  if (!isConnected) {
    return null;
  }

  if (isLoading) {
    return (
      <section className="px-4 mb-6">
        <h3 className="text-lg font-orbitron font-bold mb-4">Recent Transactions</h3>
        <div className="bg-gradient-to-r from-gray-900/80 to-gray-800/80 rounded-xl p-8 border border-gray-700/50 text-center">
          <i className="fas fa-spinner fa-spin text-neon-blue text-2xl mb-2"></i>
          <p className="text-sm text-gray-400">Loading transactions...</p>
        </div>
      </section>
    );
  }

  function getSTTransferTypeInfo(type: number): { icon: string; color: string; title: string } {
    switch (type) {
      case 0:
        return { icon: 'fa-plus-circle', color: 'text-green-400', title: 'ST Token Minted' };
      case 1:
        return { icon: 'fa-exchange-alt', color: 'text-blue-400', title: 'ST Token Received' };
      case 2:
        return { icon: 'fa-fire', color: 'text-red-400', title: 'ST Token Burned' };
      default:
        return { icon: 'fa-gift', color: 'text-pink-400', title: 'ST Token' };
    }
  }

  const displayData = viewMode === 'all' ? transactions : [];
  const displaySTData = viewMode === 'st_tokens' ? stTransfers : [];
  const hasNoData = viewMode === 'all' ? transactions.length === 0 : stTransfers.length === 0;

  if (hasNoData && !isLoading) {
    return (
      <section className="px-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-orbitron font-bold">Recent Transactions</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('all')}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${viewMode === 'all' ? 'bg-neon-blue text-black' : 'bg-gray-800 text-gray-400'}`}
              data-testid="button-view-all"
            >
              All
            </button>
            <button
              onClick={() => setViewMode('st_tokens')}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${viewMode === 'st_tokens' ? 'bg-pink-500 text-white' : 'bg-gray-800 text-gray-400'}`}
              data-testid="button-view-st"
            >
              ST Tokens
            </button>
          </div>
        </div>
        <div className="bg-gradient-to-r from-gray-900/80 to-gray-800/80 rounded-xl p-8 border border-gray-700/50 text-center">
          <i className="fas fa-receipt text-gray-600 text-3xl mb-3"></i>
          <p className="text-sm text-gray-400 mb-2">No {viewMode === 'st_tokens' ? 'ST token transfers' : 'transactions'} yet</p>
          <p className="text-xs text-gray-500">Your {viewMode === 'st_tokens' ? 'ST token history' : 'transaction history'} will appear here</p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 mb-6">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h3 className="text-lg font-orbitron font-bold">Recent Transactions</h3>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => setViewMode('all')}
            className={`text-xs px-3 py-1 rounded-full transition-colors ${viewMode === 'all' ? 'bg-neon-blue text-black' : 'bg-gray-800 text-gray-400'}`}
            data-testid="button-view-all"
          >
            All
          </button>
          <button
            onClick={() => setViewMode('st_tokens')}
            className={`text-xs px-3 py-1 rounded-full transition-colors ${viewMode === 'st_tokens' ? 'bg-pink-500 text-white' : 'bg-gray-800 text-gray-400'}`}
            data-testid="button-view-st"
          >
            ST Tokens
          </button>
          <button 
            onClick={() => window.location.href = '/transactions'}
            className="text-neon-blue text-sm font-medium hover:text-neon-blue/80 transition-colors"
          >
            View All
          </button>
        </div>
      </div>

      {viewMode === 'st_tokens' && (
        <div className="space-y-3">
          {displaySTData.map((transfer, index) => {
            const typeInfo = getSTTransferTypeInfo(transfer.type);
            return (
              <div
                key={`st-${transfer.timestamp}-${index}`}
                className="bg-gradient-to-r from-gray-900/80 to-gray-800/80 rounded-xl p-4 border border-gray-700/50 hover:border-pink-500/30 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center">
                      <i className={`fas ${typeInfo.icon} ${typeInfo.color}`}></i>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{typeInfo.title}</p>
                      <p className="text-xs text-gray-400">{formatTimestamp(transfer.timestamp)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${typeInfo.color}`}>
                      +{parseFloat(transfer.amount).toFixed(4)} ST
                    </p>
                    <div className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full inline-block">
                      Completed
                    </div>
                  </div>
                </div>
                {parseFloat(transfer.usdtAmount || '0') > 0 && (
                  <div className="text-xs text-gray-400 flex items-center space-x-2">
                    <i className="fas fa-dollar-sign"></i>
                    <span>From {parseFloat(transfer.usdtAmount).toFixed(2)} USDT investment</span>
                  </div>
                )}
                {transfer.from && typeof transfer.from === 'string' && transfer.from !== '' && transfer.from !== ethers.ZeroAddress && (
                  <div className="text-xs text-gray-400 flex items-center space-x-2">
                    <i className="fas fa-user"></i>
                    <span>From: {transfer.from.slice(0, 6)}...{transfer.from.slice(-4)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'all' && (
        <div className="space-y-3">
          {displayData.map((tx, index) => (
          <div
            key={`${tx.blockNumber}-${index}`}
            className="bg-gradient-to-r from-gray-900/80 to-gray-800/80 rounded-xl p-4 border border-gray-700/50 hover:border-neon-blue/30 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center`}>
                  <i className={`fas ${tx.icon} ${tx.color}`}></i>
                </div>
                <div>
                  <p className="font-medium text-sm">{tx.title}</p>
                  <p className="text-xs text-gray-400">{formatTimestamp(tx.timestamp)}</p>
                </div>
              </div>
              <div className="text-right">
                {parseFloat(tx.amount) > 0 ? (
                  <p className={`font-bold ${tx.color}`}>
                    +{parseFloat(tx.amount).toFixed(4)} {tx.type === 'st_reward' || tx.title.includes('ST Token') ? 'ST' : 'USDT'}
                  </p>
                ) : (
                  <p className={`font-bold ${tx.color}`}>
                    {tx.title}
                  </p>
                )}
                <div className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full inline-block">
                  Completed
                </div>
              </div>
            </div>
            {tx.poolIndex && tx.poolIndex > 0 && (
              <div className="text-xs text-gray-400 flex items-center space-x-2">
                <i className="fas fa-swimming-pool"></i>
                <span>Pool #{Math.floor(Number(tx.poolIndex) || 0)}</span>
              </div>
            )}
            {tx.fromUser && (
              <div className="text-xs text-gray-400 flex items-center space-x-2">
                <i className="fas fa-user"></i>
                <span>From: {tx.fromUser.slice(0, 6)}...{tx.fromUser.slice(-4)}</span>
              </div>
            )}
          </div>
        ))}
        </div>
      )}
    </section>
  );
}
