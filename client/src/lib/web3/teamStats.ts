import { ethers } from 'ethers';
import { getSpeedTrackReadOnly } from './contracts';
import { USDT_DECIMALS } from './config';

export interface TeamMemberInfo {
  userAddr: string;
  userId: string;
  name: string;
  investedAmount: string;
  activationLevel: string;
  isActivated: boolean;
}

export interface GlobalPoolInfo {
  currentPoolNumber: string;
  poolIndex: string;
  poolCapacity: string;
  totalInvested: string;
  totalParticipants: string;
  percentFilled: string;
  estimatedTimeLeft: string;
  isActive: boolean;
}

/**
 * Get direct team members (referrals) using contract read functions
 * Uses directReferrals mapping and getDirectTeamCount for counting
 */
export async function getDirectMembers(userAddress?: string): Promise<TeamMemberInfo[]> {
  try {
    if (!userAddress) {
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        const provider = new ethers.BrowserProvider((window as any).ethereum);
        const signer = await provider.getSigner();
        userAddress = await signer.getAddress();
      } else {
        return [];
      }
    }
    
    const contract = await getSpeedTrackReadOnly();
    
    // Get direct team count first
    const directCount = await contract.getDirectReferralCount(userAddress).catch(() => BigInt(0));
    const count = Number(directCount);
    
    if (count === 0) {
      return [];
    }
    
    // Fetch direct referrals from mapping (limited to avoid too many calls)
    const members: TeamMemberInfo[] = [];
    const limit = Math.min(count, 20); // Limit to first 20 to avoid rate limits
    
    for (let i = 0; i < limit; i++) {
      try {
        const referralAddr = await contract.directReferrals(userAddress, i);
        if (referralAddr && referralAddr !== ethers.ZeroAddress) {
          const user = await contract.getUser(referralAddr);
          members.push({
            userAddr: referralAddr,
            userId: '0',
            name: user.name || 'Anonymous',
            investedAmount: ethers.formatUnits(user.investedAmount, USDT_DECIMALS),
            activationLevel: user.activationLevel.toString(),
            isActivated: user.isActivated
          });
        }
      } catch (e) {
        // Index out of bounds or user doesn't exist
        break;
      }
    }
    
    return members;
  } catch (error) {
    console.error('Error fetching direct members:', error);
    return [];
  }
}

/**
 * Get total team count (direct referrals)
 * Uses getDirectReferralCount contract function
 */
export async function getTotalTeamCount(userAddress?: string): Promise<number> {
  try {
    if (!userAddress) {
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        const provider = new ethers.BrowserProvider((window as any).ethereum);
        const signer = await provider.getSigner();
        userAddress = await signer.getAddress();
      } else {
        return 0;
      }
    }
    
    const contract = await getSpeedTrackReadOnly();
    
    // Get direct referral count using contract function
    const count = await contract.getDirectReferralCount(userAddress).catch(() => BigInt(0));
    return Number(count);
  } catch (error) {
    console.error('Error fetching total team count:', error);
    return 0;
  }
}

/**
 * Get count of users at specific activation level
 */
export async function getLevelCount(level: number): Promise<number> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const count = await contract.getLevelCount(level);
    return Number(count);
  } catch (error) {
    console.error(`Error fetching level ${level} count:`, error);
    return 0;
  }
}

/**
 * Get level breakdown (counts for all 5 levels)
 */
export async function getLevelBreakdown(): Promise<{ level: number; count: number }[]> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const levels = [0, 1, 2, 3, 4];
    
    const counts = await Promise.all(
      levels.map(level => contract.getLevelCount(level))
    );
    
    return levels.map((level, index) => ({
      level,
      count: Number(counts[index])
    }));
  } catch (error) {
    console.error('Error fetching level breakdown:', error);
    return [0, 1, 2, 3, 4].map(level => ({ level, count: 0 }));
  }
}

/**
 * Get global pool status using currentGlobalPoolIndex and pools()
 */
export async function getGlobalPoolStatus(): Promise<GlobalPoolInfo | null> {
  try {
    const contract = await getSpeedTrackReadOnly();
    
    // Get current global pool index
    const globalIdx = await contract.currentGlobalPoolIndex();
    
    // Get pool info directly using pools(index)
    const pool = await contract.pools(globalIdx);
    
    // Parse values properly - pool returns (size, currentFilled, isGlobal, owner, unpaidCapital)
    const capacity = ethers.formatUnits(pool[0] || pool.size, USDT_DECIMALS);
    const filled = ethers.formatUnits(pool[1] || pool.currentFilled, USDT_DECIMALS);
    
    // Calculate percentage from actual values
    const capacityNum = parseFloat(capacity);
    const filledNum = parseFloat(filled);
    const percentFilled = capacityNum > 0 ? Math.min((filledNum / capacityNum) * 100, 100) : 0;
    
    // Determine if pool is still active (not 100% filled)
    const isActive = percentFilled < 100;
    
    return {
      currentPoolNumber: globalIdx.toString(),
      poolIndex: globalIdx.toString(),
      poolCapacity: capacity,
      totalInvested: filled,
      totalParticipants: '0',
      percentFilled: percentFilled.toFixed(2),
      estimatedTimeLeft: '0',
      isActive
    };
  } catch (error) {
    console.error('Error fetching global pool status:', error);
    return null;
  }
}

/**
 * Check if user is eligible for global pool
 */
export async function isEligibleForGlobal(userAddress: string): Promise<boolean> {
  try {
    const contract = await getSpeedTrackReadOnly();
    return await contract.isEligibleForGlobal(userAddress);
  } catch (error) {
    console.error('Error checking global eligibility:', error);
    return false;
  }
}
