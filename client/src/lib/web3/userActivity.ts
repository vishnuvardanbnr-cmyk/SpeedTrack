import { ethers } from 'ethers';
import { getSpeedTrackReadOnly } from './contracts';
import { USDT_DECIMALS } from './config';

export interface RecentAction {
  action: string;
  amount: string;
  poolIndex: string;
  fromUser: string;
  timestamp: number;
}

// Contract enum: Investment=0, Refund=1, LevelIncome=2, ROIClaim=3, Activation=4, STReward=5
const TX_TYPE_MAP: Record<number, string> = {
  0: 'INVEST',
  1: 'CAPITAL_RETURN',
  2: 'LEVEL_INCOME',
  3: 'ROI_CLAIM',
  4: 'ACTIVATION',
  5: 'ST_REWARD'
};

/**
 * Get user's recent actions/transactions using getUserTxRecords
 */
export async function getRecentActions(userAddress: string): Promise<RecentAction[]> {
  try {
    const contract = await getSpeedTrackReadOnly();
    // Use getUserTxRecords which returns all transaction records
    const txRecords = await contract.getUserTxRecords(userAddress).catch(() => []);
    
    if (!txRecords || txRecords.length === 0) return [];
    
    // Get last 10 records
    const recentTxs = txRecords.slice(-10);
    
    return recentTxs.map((tx: any) => {
      const txType = Number(tx.txType);
      const action = TX_TYPE_MAP[txType] || 'UNKNOWN';
      // Log raw values for debugging
      if (txType === 5) {
        console.log('ST_REWARD raw amount:', tx.amount?.toString(), 'txType:', txType);
      }
      // All transaction amounts are stored in USDT decimals (6) in the contract
      return {
        action,
        amount: tx.amount ? ethers.formatUnits(tx.amount, USDT_DECIMALS) : '0',
        poolIndex: String(tx.poolIndex || 0),
        fromUser: ethers.ZeroAddress,
        timestamp: tx.timestamp ? Number(tx.timestamp) : 0
      };
    }).reverse();
  } catch (error) {
    console.error('Error fetching recent actions:', error);
    return [];
  }
}

/**
 * Get formatted recent actions with readable timestamps
 */
export async function getFormattedRecentActions(userAddress: string): Promise<Array<RecentAction & { timeAgo: string }>> {
  const actions = await getRecentActions(userAddress);
  
  return actions.map(action => ({
    ...action,
    timeAgo: getTimeAgo(action.timestamp)
  }));
}

/**
 * Helper to convert timestamp to "time ago" format
 */
function getTimeAgo(timestamp: number): string {
  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestamp;
  
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 604800)}w ago`;
}
