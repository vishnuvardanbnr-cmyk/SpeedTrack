import { ethers } from 'ethers';
import { getSpeedTrackReadOnly } from './contracts';
import { getPoolDetails } from './poolInvestments';

export interface RootLeaderPool {
  poolIndex: number;
  poolId: string;
  size: string;
  currentFilled: string;
  unpaidCapital: string;
  percentFilled: number;
  isActive: boolean;
}

/**
 * Get root leader pool ID by index
 */
export async function getRootLeaderPool(
  userAddress: string,
  index: number
): Promise<string> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const poolId = await contract.rootLeaderPools(userAddress, index);
    return poolId.toString();
  } catch (error) {
    console.error(`Error fetching root leader pool ${index}:`, error);
    return '0';
  }
}

/**
 * Get all root leader pools for a user
 */
export async function getAllRootLeaderPools(
  userAddress: string,
  maxPools: number = 10
): Promise<RootLeaderPool[]> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const pools: RootLeaderPool[] = [];
    
    // First, get the count of pools for this user
    let poolCount = 0;
    try {
      poolCount = Number(await contract.getRootLeaderPoolCount(userAddress));
    } catch (e) {
      console.log('getRootLeaderPoolCount not available, using iteration');
    }
    
    const limit = poolCount > 0 ? Math.min(poolCount, maxPools) : maxPools;
    
    for (let i = 0; i < limit; i++) {
      try {
        const poolId = await contract.rootLeaderPools(userAddress, i);
        const poolIdNum = Number(poolId);
        
        // Pool index 0 is the global pool, personal pools start from 1
        // So if we get 0, it means the array access failed or is empty
        if (poolIdNum === 0 && poolCount === 0) {
          break;
        }
        
        // Get pool details (personal pools have index >= 1)
        const poolDetails = await getPoolDetails(poolIdNum);
        
        if (poolDetails && parseFloat(poolDetails.size) > 0) {
          pools.push({
            poolIndex: i,
            poolId: poolId.toString(),
            size: poolDetails.size,
            currentFilled: poolDetails.currentFilled,
            unpaidCapital: poolDetails.unpaidCapital,
            percentFilled: poolDetails.percentFilled,
            isActive: poolDetails.percentFilled < 100
          });
        }
      } catch (error) {
        // Array index out of bounds - no more pools
        break;
      }
    }
    
    return pools;
  } catch (error) {
    console.error('Error fetching root leader pools:', error);
    return [];
  }
}

/**
 * Check if user is a root leader using viewer or getUser
 */
export async function isRootLeader(userAddress: string): Promise<boolean> {
  try {
    // Try viewer first
    try {
      const { getSpeedTrackViewerReadOnly } = await import('./contracts');
      const viewer = await getSpeedTrackViewerReadOnly();
      const baseInfo = await viewer.getUserBaseInfo(userAddress);
      return Boolean(baseInfo.isRootLeader);
    } catch (viewerError) {
      // Fallback to main contract's getUser
      const contract = await getSpeedTrackReadOnly();
      const userData = await contract.getUser(userAddress);
      return Boolean(userData.isRootLeader || userData[4]);
    }
  } catch (error) {
    console.error('Error checking root leader status:', error);
    return false;
  }
}

/**
 * Get root leader dashboard data
 */
export async function getRootLeaderDashboard(userAddress: string) {
  try {
    const [isLeader, pools] = await Promise.all([
      isRootLeader(userAddress),
      getAllRootLeaderPools(userAddress)
    ]);
    
    if (!isLeader) {
      return {
        isRootLeader: false,
        totalPools: 0,
        activePools: 0,
        completedPools: 0,
        totalSize: '0',
        totalFilled: '0',
        totalUnpaid: '0',
        pools: []
      };
    }
    
    const activePools = pools.filter(p => p.isActive).length;
    const completedPools = pools.filter(p => !p.isActive).length;
    
    const totalSize = pools.reduce((sum, p) => sum + parseFloat(p.size), 0);
    const totalFilled = pools.reduce((sum, p) => sum + parseFloat(p.currentFilled), 0);
    const totalUnpaid = pools.reduce((sum, p) => sum + parseFloat(p.unpaidCapital), 0);
    
    return {
      isRootLeader: true,
      totalPools: pools.length,
      activePools,
      completedPools,
      totalSize: totalSize.toFixed(6),
      totalFilled: totalFilled.toFixed(6),
      totalUnpaid: totalUnpaid.toFixed(6),
      pools
    };
  } catch (error) {
    console.error('Error fetching root leader dashboard:', error);
    return {
      isRootLeader: false,
      totalPools: 0,
      activePools: 0,
      completedPools: 0,
      totalSize: '0',
      totalFilled: '0',
      totalUnpaid: '0',
      pools: []
    };
  }
}
