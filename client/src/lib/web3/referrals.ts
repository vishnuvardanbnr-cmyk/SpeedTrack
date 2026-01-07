import { ethers } from 'ethers';
import { getSpeedTrackReadOnly } from './contracts';
import { formatReferralLink, formatShortReferralLink } from './referralCode';
import { USDT_DECIMALS } from './config';

export interface ReferralStats {
  totalReferrals: number;
  totalEarned: string;
  levelIncome: string;
  directReferrals: number;
  referralLink: string;
  shortLink: string;
  referralCode: string;
}

export interface NetworkLevel {
  level: number;
  users: number;
  earned: string;
}

// Cache for referral stats
const referralStatsCache = new Map<string, { data: ReferralStats; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

export async function getReferralStats(userAddress: string): Promise<ReferralStats> {
  // Check cache first
  const cached = referralStatsCache.get(userAddress.toLowerCase());
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    
    // Get user data which includes totalLevelIncome
    const userData = await speedTrack.getUser(userAddress).catch(() => null);
    const levelIncome = userData?.totalLevelIncome || BigInt(0);

    // Get direct referral count using the contract function
    const directReferralCount = await speedTrack.getDirectReferralCount(userAddress).catch(() => BigInt(0));
    const directReferrals = Number(directReferralCount);

    // Fetch referral code from blockchain (for root leaders)
    const { getCodeFromWalletAsync } = await import('./referralCode');
    const referralCode = await getCodeFromWalletAsync(userAddress);
    const referralLink = formatReferralLink(userAddress, undefined, referralCode);
    const shortLink = formatShortReferralLink(userAddress, referralCode);
    const formattedIncome = levelIncome ? ethers.formatUnits(levelIncome, USDT_DECIMALS) : '0';

    const result = {
      totalReferrals: directReferrals,
      totalEarned: formattedIncome,
      levelIncome: formattedIncome,
      directReferrals,
      referralLink,
      shortLink,
      referralCode
    };
    
    // Cache the result
    referralStatsCache.set(userAddress.toLowerCase(), { data: result, timestamp: Date.now() });
    
    return result;
  } catch (error) {
    console.error('Error fetching referral stats:', error);
    
    const { getCodeFromWalletAsync } = await import('./referralCode');
    const referralCode = await getCodeFromWalletAsync(userAddress);
    const referralLink = formatReferralLink(userAddress, undefined, referralCode);
    const shortLink = formatShortReferralLink(userAddress, referralCode);
    
    return {
      totalReferrals: 0,
      totalEarned: '0',
      levelIncome: '0',
      directReferrals: 0,
      referralLink,
      shortLink,
      referralCode
    };
  }
}

// Cache for network levels
const networkLevelsCache = new Map<string, { data: NetworkLevel[]; timestamp: number }>();

export async function getNetworkLevels(userAddress: string): Promise<NetworkLevel[]> {
  // Check cache
  const cached = networkLevelsCache.get(userAddress.toLowerCase());
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const levels: NetworkLevel[] = [];
    
    // Fetch all 12 levels of team counts and income
    for (let i = 0; i < 12; i++) {
      try {
        // Get level team count from contract: levelTeamCount[user][level]
        const teamCount = await speedTrack.levelTeamCount(userAddress, i).catch(() => BigInt(0));
        const count = Number(teamCount);
        
        // Get level income for this level
        const levelIncomeValue = await speedTrack.levelIncome(userAddress, i).catch(() => BigInt(0));
        const formattedIncome = levelIncomeValue ? ethers.formatUnits(levelIncomeValue, USDT_DECIMALS) : '0';
        
        levels.push({
          level: i + 1,
          users: count,
          earned: formattedIncome
        });
      } catch (e) {
        // Add empty level on error
        levels.push({
          level: i + 1,
          users: 0,
          earned: '0'
        });
      }
    }
    
    // Cache result
    networkLevelsCache.set(userAddress.toLowerCase(), { data: levels, timestamp: Date.now() });
    
    return levels;
  } catch (error) {
    console.error('Error fetching network levels:', error);
    // Return empty array for all 12 levels
    return Array.from({ length: 12 }, (_, i) => ({
      level: i + 1,
      users: 0,
      earned: '0'
    }));
  }
}

export async function getReferralClicks(_userAddress: string): Promise<number> {
  // This would require backend tracking or events
  return 0;
}

export async function getReferralConversionRate(userAddress: string): Promise<number> {
  try {
    const clicks = await getReferralClicks(userAddress);
    const stats = await getReferralStats(userAddress);
    
    if (clicks === 0) return 0;
    return (stats.totalReferrals / clicks) * 100;
  } catch {
    return 0;
  }
}
