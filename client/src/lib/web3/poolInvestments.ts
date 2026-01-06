import { ethers } from 'ethers';
import { getSpeedTrackReadOnly } from './contracts';
import { USDT_DECIMALS } from './config';

export interface UserPoolInvestment {
  poolIndex: number;
  amount: string;
  poolSize: string;
  poolFilled: string;
  isGlobal: boolean;
  owner: string;
  unpaidCapital: string;
  percentFilled: number;
}

/**
 * Get user's investment in a specific pool
 */
export async function getUserInvestmentInPool(
  userAddress: string,
  poolIndex: number
): Promise<string> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const investment = await contract.getPendingRefund(userAddress, poolIndex);
    return ethers.formatUnits(investment, USDT_DECIMALS);
  } catch (error) {
    console.error(`Error fetching investment for pool ${poolIndex}:`, error);
    return '0';
  }
}

/**
 * Get all user's pool investments (scans active pools)
 */
export async function getAllUserPoolInvestments(
  userAddress: string,
  maxPools: number = 50
): Promise<UserPoolInvestment[]> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const investments: UserPoolInvestment[] = [];
    
    // Get total pools count
    let totalPools = maxPools;
    try {
      const count = await contract.getTotalPools();
      totalPools = Math.min(Number(count), maxPools);
    } catch (e) {
      console.log('Using default max pools count');
    }
    
    // Scan pools to find user's investments
    for (let i = 0; i < totalPools; i++) {
      try {
        const [investment, poolInfo] = await Promise.all([
          contract.getPendingRefund(userAddress, i),
          contract.getPoolInfo(i)
        ]);
        
        const investmentAmount = ethers.formatUnits(investment, USDT_DECIMALS);
        
        // Only include pools where user has invested
        if (parseFloat(investmentAmount) > 0) {
          // Contract returns: [poolOwner, size, currentFilled, isFull, isGlobal]
          const owner = poolInfo[0];
          const poolSize = ethers.formatUnits(poolInfo[1], USDT_DECIMALS);
          const poolFilled = ethers.formatUnits(poolInfo[2], USDT_DECIMALS);
          const isGlobal = poolInfo[4];
          const unpaidCapital = '0'; // Not in this deployed contract version
          
          const percentFilled = parseFloat(poolSize) > 0 
            ? (parseFloat(poolFilled) / parseFloat(poolSize)) * 100 
            : 0;
          
          investments.push({
            poolIndex: i,
            amount: investmentAmount,
            poolSize,
            poolFilled,
            isGlobal,
            owner,
            unpaidCapital,
            percentFilled
          });
        }
      } catch (error) {
        // Pool doesn't exist, stop scanning
        break;
      }
    }
    
    return investments;
  } catch (error) {
    console.error('Error fetching user pool investments:', error);
    return [];
  }
}

/**
 * Get pool details by index
 */
export async function getPoolDetails(poolIndex: number) {
  try {
    const contract = await getSpeedTrackReadOnly();
    const poolInfo = await contract.getPoolInfo(poolIndex);
    
    // Contract returns: [poolOwner, size, currentFilled, isFull, isGlobal]
    const owner = poolInfo[0];
    const size = ethers.formatUnits(poolInfo[1], USDT_DECIMALS);
    const currentFilled = ethers.formatUnits(poolInfo[2], USDT_DECIMALS);
    const isGlobal = poolInfo[4];
    
    return {
      poolIndex,
      size,
      currentFilled,
      isGlobal,
      owner,
      unpaidCapital: '0', // Not in this deployed contract version
      percentFilled: parseFloat(size) > 0
        ? (parseFloat(currentFilled) / parseFloat(size)) * 100
        : 0
    };
  } catch (error) {
    console.error(`Error fetching pool ${poolIndex} details:`, error);
    return null;
  }
}

/**
 * Get user's total invested across all pools
 */
export async function getUserTotalPoolInvestments(userAddress: string): Promise<string> {
  try {
    const investments = await getAllUserPoolInvestments(userAddress);
    const total = investments.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
    return total.toFixed(6);
  } catch (error) {
    console.error('Error calculating total pool investments:', error);
    return '0';
  }
}
