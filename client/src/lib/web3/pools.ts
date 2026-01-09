import { ethers } from 'ethers';
import { getSpeedTrackContract, getSpeedTrackReadOnly, getSpeedTrackViewerReadOnly, checkUSDTAllowance, approveUSDT } from './contracts';
import { USDT_DECIMALS } from './config';

export interface PoolInfo {
  poolIndex: number;
  size: string;
  currentFilled: string;
  isGlobal: boolean;
  owner: string;
  unpaidCapital: string;
  queueLength: number;
  progress: number;
}

// Cache for pool info
const poolInfoCache = new Map<number, { data: PoolInfo; timestamp: number }>();
const POOL_CACHE_DURATION = 15000; // 15 seconds

// Helper function to safely format BigInt values
function safeFormatUnits(value: any, decimals: number): string {
  try {
    if (!value || value === null || value === undefined) return '0';
    return ethers.formatUnits(value, decimals);
  } catch (error) {
    console.error('Error formatting units:', error);
    return '0';
  }
}

// Helper function to safely calculate percentage
function safePercentage(numerator: number, denominator: number): number {
  if (!denominator || denominator === 0 || !isFinite(denominator)) return 0;
  if (!numerator || !isFinite(numerator)) return 0;
  
  const result = (numerator / denominator) * 100;
  
  if (!isFinite(result) || isNaN(result)) return 0;
  return Math.min(Math.max(result, 0), 100);
}

export async function getPoolInfo(poolIndex: number): Promise<PoolInfo> {
  // Check cache first
  const cached = poolInfoCache.get(poolIndex);
  if (cached && Date.now() - cached.timestamp < POOL_CACHE_DURATION) {
    return cached.data;
  }
  
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const poolData = await speedTrack.getPoolInfo(poolIndex);
    
    // Contract returns tuple: [size, currentFilled, isGlobal, poolOwner, unpaidCapital, queueLength]
    const size = safeFormatUnits(poolData[0] || poolData.size, USDT_DECIMALS);
    const currentFilled = safeFormatUnits(poolData[1] || poolData.currentFilled, USDT_DECIMALS);
    const isGlobal = poolData[2] ?? poolData.isGlobal ?? false;
    const owner = poolData[3] || poolData.poolOwner || ethers.ZeroAddress;
    const unpaidCapital = safeFormatUnits(poolData[4] || poolData.unpaidCapital || 0, USDT_DECIMALS);
    const queueLength = Number(poolData[5] || poolData.queueLength || 0);
    
    // Safe division with validation
    const sizeNum = parseFloat(size);
    const filledNum = parseFloat(currentFilled);
    const progress = safePercentage(filledNum, sizeNum);
    
    const result = {
      poolIndex,
      size,
      currentFilled,
      isGlobal,
      owner,
      unpaidCapital,
      queueLength,
      progress
    };
    
    // Cache the result
    poolInfoCache.set(poolIndex, { data: result, timestamp: Date.now() });
    
    return result;
  } catch (error: any) {
    console.error(`Error fetching pool ${poolIndex} info:`, error?.message || error);
    
    // Return safe defaults
    return {
      poolIndex,
      size: '0',
      currentFilled: '0',
      isGlobal: false,
      owner: ethers.ZeroAddress,
      unpaidCapital: '0',
      queueLength: 0,
      progress: 0
    };
  }
}

export async function investInPool(poolIndex: number, amount: string, userAddress: string): Promise<ethers.ContractTransactionResponse> {
  console.log('=== INVESTMENT START ===');
  console.log('Pool Index:', poolIndex);
  console.log('Amount:', amount);
  console.log('User:', userAddress);
  
  const speedTrack = await getSpeedTrackContract();
  const amountWei = ethers.parseUnits(amount, USDT_DECIMALS);
  
  // Check allowance first
  console.log('Checking USDT allowance...');
  const allowance = await checkUSDTAllowance(userAddress);
  const allowanceWei = ethers.parseUnits(allowance, USDT_DECIMALS);
  console.log('Current allowance:', allowance, 'USDT');
  console.log('Required amount:', amount, 'USDT');
  
  if (allowanceWei < amountWei) {
    console.log('Insufficient allowance, requesting approval...');
    try {
      const approveTx = await approveUSDT(amount);
      console.log('Approval tx sent:', approveTx.hash);
      const approveReceipt = await approveTx.wait();
      console.log('Approval confirmed:', approveReceipt?.hash);
    } catch (approveError: any) {
      console.error('Approval failed:', approveError);
      throw new Error('USDT approval failed. Please approve USDT spending and try again.');
    }
  } else {
    console.log('Sufficient allowance, proceeding with investment...');
  }

  console.log('Sending invest transaction to pool', poolIndex, 'with amount', amountWei.toString());
  return await speedTrack.invest(poolIndex, amountWei);
}

export async function getInvestmentInPool(userAddress: string, poolIndex: number): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const investment = await speedTrack.getInvestmentInPool(userAddress, poolIndex);
    return safeFormatUnits(investment, USDT_DECIMALS);
  } catch (error) {
    console.error('Error fetching investment in pool:', error);
    return '0';
  }
}

export async function getPendingRefund(userAddress: string, poolIndex: number): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const refund = await speedTrack.getPendingRefund(userAddress, poolIndex);
    return safeFormatUnits(refund, USDT_DECIMALS);
  } catch (error) {
    console.error('Error fetching pending refund:', error);
    return '0';
  }
}

export async function isEligibleForGlobal(userAddress: string): Promise<boolean> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    return await speedTrack.isEligibleForGlobal(userAddress);
  } catch (error) {
    console.error('Error checking global eligibility:', error);
    return false;
  }
}

export async function getMaxInvestment(levelIndex: number): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const maxInv = await speedTrack.maxInvestments(levelIndex);
    // Contract stores maxInvestments as plain numbers (not in wei)
    // Check if value is > 1e10 (indicates it's in wei format)
    const rawValue = BigInt(maxInv);
    if (rawValue > BigInt(1e10)) {
      // Value is in wei format, convert to USDT
      return safeFormatUnits(maxInv, USDT_DECIMALS);
    }
    // Value is already in USDT (plain number)
    return rawValue.toString();
  } catch (error) {
    console.error('Error fetching max investment:', error);
    return '500'; // Default fallback
  }
}

export async function getInitialPoolSize(): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const size = await speedTrack.INITIAL_POOL_SIZE();
    return safeFormatUnits(size, USDT_DECIMALS);
  } catch (error) {
    console.error('Error fetching initial pool size:', error);
    return '0';
  }
}

export async function getCurrentGlobalPoolIndex(): Promise<number> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const index = await speedTrack.currentGlobalPoolIndex();
    return Number(index);
  } catch (error) {
    console.error('Error fetching current global pool index:', error);
    return 0;
  }
}

export async function getTotalPools(): Promise<number> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const total = await speedTrack.getTotalPools();
    return Number(total);
  } catch (error) {
    console.error('Error fetching total pools:', error);
    return 1;
  }
}

export interface UserPoolInfo {
  isRootLeader: boolean;
  eligibleForGlobal: boolean;
  hasPersonalPool: boolean;
  personalPoolIndex: number;
  personalPoolCount: number;
  personalPoolSize: string;
  personalPoolFilled: string;
  showGlobalPool: boolean;
  globalPoolIndex: number;
  globalPoolNumber: number; // User-facing pool number (1, 2, 3...)
  globalPoolSize: string;
  globalPoolFilled: string;
  assignedRootLeader: string;
  assignedPoolIndex: number;
  assignedPoolSize: string;
  assignedPoolFilled: string;
}

export async function getUserCurrentPoolInfo(userAddress: string): Promise<UserPoolInfo> {
  try {
    // Use main contract for user data, viewer for pool meta
    const speedTrack = await getSpeedTrackReadOnly();
    const userData = await speedTrack.getUser(userAddress);
    
    const isRootLeader = userData.isRootLeader ?? userData[4];
    const eligibleForGlobal = userData.eligibleForGlobal ?? userData[9];
    
    // Get global pool info from viewer or main contract
    let globalPoolIdx = 0;
    let globalPoolNum = 1;
    let globalSize = BigInt(0);
    let globalFilled = BigInt(0);
    
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const globalMeta = await viewer.getGlobalPoolMeta();
      globalPoolIdx = Number(globalMeta.poolIndex ?? globalMeta[0]);
      globalPoolNum = Number(globalMeta.poolNumber ?? globalMeta[1]);
      globalSize = globalMeta.size ?? globalMeta[2];
      globalFilled = globalMeta.filled ?? globalMeta[3];
    } catch (viewerError) {
      globalPoolIdx = Number(await speedTrack.currentGlobalPoolIndex());
      globalPoolNum = Number(await speedTrack.currentGlobalPoolNumber());
      const poolData = await speedTrack.getPoolInfo(globalPoolIdx);
      globalSize = poolData[0];
      globalFilled = poolData[1];
    }
    
    let poolInfo: any = {
      isRootLeader,
      eligibleForGlobal,
      hasPersonalPool: false,
      personalPoolIndex: 0,
      personalPoolCount: 0,
      personalPoolSize: BigInt(0),
      personalPoolFilled: BigInt(0),
      showGlobalPool: eligibleForGlobal,
      globalPoolIndex: globalPoolIdx,
      globalPoolNumber: globalPoolNum,
      globalPoolSize: globalSize,
      globalPoolFilled: globalFilled,
      assignedRootLeader: ethers.ZeroAddress,
      assignedPoolIndex: 0,
      assignedPoolSize: BigInt(0),
      assignedPoolFilled: BigInt(0)
    };
    
    if (isRootLeader) {
      // Get root leader's personal pool info
      try {
        const viewer = await getSpeedTrackViewerReadOnly();
        const leaderMeta = await viewer.getRootLeaderPoolMeta(userAddress);
        poolInfo.personalPoolCount = Number(leaderMeta.poolCount ?? leaderMeta[0]);
        poolInfo.hasPersonalPool = poolInfo.personalPoolCount > 0;
        if (poolInfo.hasPersonalPool) {
          poolInfo.personalPoolIndex = Number(leaderMeta.latestPoolIndex ?? leaderMeta[1]);
          poolInfo.personalPoolSize = leaderMeta.latestPoolSize ?? leaderMeta[2];
          poolInfo.personalPoolFilled = leaderMeta.latestPoolFilled ?? leaderMeta[3];
        }
      } catch (viewerError) {
        const poolCount = Number(await speedTrack.getRootLeaderPoolCount(userAddress));
        poolInfo.personalPoolCount = poolCount;
        poolInfo.hasPersonalPool = poolCount > 0;
        if (poolCount > 0) {
          const idx = Number(await speedTrack.rootLeaderPools(userAddress, poolCount - 1));
          poolInfo.personalPoolIndex = idx;
          const poolData = await speedTrack.getPoolInfo(idx);
          poolInfo.personalPoolSize = poolData[0];
          poolInfo.personalPoolFilled = poolData[1];
        }
      }
    } else {
      // For regular users, find their root leader and get their pool info
      // Walk up the referral chain to find the root leader
      const referrer = userData.referrer ?? userData[3];
      
      if (referrer && referrer !== ethers.ZeroAddress) {
        let currentAddress = referrer;
        let rootLeader: string | null = null;
        
        // Walk up to 12 levels to find root leader
        for (let i = 0; i < 12; i++) {
          try {
            const refData = await speedTrack.getUser(currentAddress);
            const isRefRootLeader = refData.isRootLeader ?? refData[4];
            
            if (isRefRootLeader) {
              rootLeader = currentAddress;
              break;
            }
            
            const nextReferrer = refData.referrer ?? refData[3];
            if (!nextReferrer || nextReferrer === ethers.ZeroAddress) {
              break;
            }
            currentAddress = nextReferrer;
          } catch (e) {
            console.error('Error walking referral chain:', e);
            break;
          }
        }
        
        // If we found a root leader, get their pool info
        if (rootLeader) {
          poolInfo.assignedRootLeader = rootLeader;
          
          // Check if root leader is eligible for global pool
          try {
            const leaderData = await speedTrack.getUser(rootLeader);
            const leaderEligibleForGlobal = leaderData.eligibleForGlobal ?? leaderData[9];
            
            if (leaderEligibleForGlobal) {
              // Root leader is in global pool - user should see global pool too
              console.log('✅ Root leader is eligible for global pool, user follows');
              poolInfo.showGlobalPool = true;
              poolInfo.eligibleForGlobal = true; // User inherits eligibility from leader
            }
          } catch (leaderCheckError) {
            console.log('Error checking leader eligibility:', leaderCheckError);
          }
          
          try {
            const viewer = await getSpeedTrackViewerReadOnly();
            const leaderMeta = await viewer.getRootLeaderPoolMeta(rootLeader);
            const leaderPoolCount = Number(leaderMeta.poolCount ?? leaderMeta[0]);
            
            if (leaderPoolCount > 0) {
              poolInfo.assignedPoolIndex = Number(leaderMeta.latestPoolIndex ?? leaderMeta[1]);
              poolInfo.assignedPoolSize = leaderMeta.latestPoolSize ?? leaderMeta[2];
              poolInfo.assignedPoolFilled = leaderMeta.latestPoolFilled ?? leaderMeta[3];
            }
          } catch (viewerError) {
            // Fallback to main contract
            const poolCount = Number(await speedTrack.getRootLeaderPoolCount(rootLeader));
            if (poolCount > 0) {
              const idx = Number(await speedTrack.rootLeaderPools(rootLeader, poolCount - 1));
              poolInfo.assignedPoolIndex = idx;
              const poolData = await speedTrack.getPoolInfo(idx);
              poolInfo.assignedPoolSize = poolData[0];
              poolInfo.assignedPoolFilled = poolData[1];
            }
          }
        }
      }
    }
    
    // DEBUG: Log raw contract data
    console.log("DEBUG getUserCurrentPoolInfo RAW:", {
      userAddress: userAddress.slice(0, 10) + "...",
      isRootLeader: poolInfo.isRootLeader,
      assignedPoolIndex: poolInfo.assignedPoolIndex?.toString(),
      assignedPoolSize_raw: poolInfo.assignedPoolSize?.toString(),
      assignedPoolFilled_raw: poolInfo.assignedPoolFilled?.toString(),
      personalPoolSize_raw: poolInfo.personalPoolSize?.toString(),
      personalPoolFilled_raw: poolInfo.personalPoolFilled?.toString()
    });
    
    return {
      isRootLeader: poolInfo.isRootLeader,
      eligibleForGlobal: poolInfo.eligibleForGlobal,
      hasPersonalPool: poolInfo.hasPersonalPool,
      personalPoolIndex: Number(poolInfo.personalPoolIndex),
      personalPoolCount: Number(poolInfo.personalPoolCount),
      personalPoolSize: safeFormatUnits(poolInfo.personalPoolSize, USDT_DECIMALS),
      personalPoolFilled: safeFormatUnits(poolInfo.personalPoolFilled, USDT_DECIMALS),
      showGlobalPool: poolInfo.showGlobalPool,
      globalPoolIndex: Number(poolInfo.globalPoolIndex),
      globalPoolNumber: Number(poolInfo.globalPoolNumber || 1), // User-facing pool number
      globalPoolSize: safeFormatUnits(poolInfo.globalPoolSize, USDT_DECIMALS),
      globalPoolFilled: safeFormatUnits(poolInfo.globalPoolFilled, USDT_DECIMALS),
      assignedRootLeader: poolInfo.assignedRootLeader,
      assignedPoolIndex: Number(poolInfo.assignedPoolIndex),
      assignedPoolSize: safeFormatUnits(poolInfo.assignedPoolSize, USDT_DECIMALS),
      assignedPoolFilled: safeFormatUnits(poolInfo.assignedPoolFilled, USDT_DECIMALS)
    };
  } catch (error) {
    console.error('Error fetching user current pool info:', error);
    return {
      isRootLeader: false,
      eligibleForGlobal: false,
      hasPersonalPool: false,
      personalPoolIndex: 0,
      personalPoolCount: 0,
      personalPoolSize: '0',
      personalPoolFilled: '0',
      showGlobalPool: false,
      globalPoolIndex: 0,
      globalPoolNumber: 1,
      globalPoolSize: '0',
      globalPoolFilled: '0',
      assignedRootLeader: ethers.ZeroAddress,
      assignedPoolIndex: 0,
      assignedPoolSize: '0',
      assignedPoolFilled: '0'
    };
  }
}

export interface UserInvestmentInfo {
  currentPoolIndex: number;
  currentPoolInvestment: string;
  totalInvested: string;
  capitalReturned: string;
  activeInvestment: string;
}

export async function getUserInvestmentInfo(userAddress: string): Promise<UserInvestmentInfo> {
  try {
    // Use main contract's getUser directly
    const speedTrack = await getSpeedTrackReadOnly();
    const userData = await speedTrack.getUser(userAddress);
    
    const investedAmount = userData.investedAmount ?? userData[5];
    const capitalReturned = userData.capitalReturned ?? userData[6];
    const activeInvestment = investedAmount > capitalReturned ? investedAmount - capitalReturned : BigInt(0);
    
    return {
      currentPoolIndex: 0,
      currentPoolInvestment: '0',
      totalInvested: safeFormatUnits(investedAmount, USDT_DECIMALS),
      capitalReturned: safeFormatUnits(capitalReturned, USDT_DECIMALS),
      activeInvestment: safeFormatUnits(activeInvestment, USDT_DECIMALS)
    };
  } catch (error) {
    console.error('Error fetching user investment info:', error);
    return {
      currentPoolIndex: 0,
      currentPoolInvestment: '0',
      totalInvested: '0',
      capitalReturned: '0',
      activeInvestment: '0'
    };
  }
}

export async function getActiveInvestment(userAddress: string): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const active = await speedTrack.getActiveInvestment(userAddress);
    return safeFormatUnits(active, USDT_DECIMALS);
  } catch (error) {
    console.error('Error fetching active investment:', error);
    return '0';
  }
}

export async function getRootLeaderPoolCount(leaderAddress: string): Promise<number> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    const count = await speedTrack.getRootLeaderPoolCount(leaderAddress);
    return Number(count);
  } catch (error) {
    console.error('Error fetching root leader pool count:', error);
    return 0;
  }
}
