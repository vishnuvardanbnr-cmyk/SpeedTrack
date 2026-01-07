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
    // Try SpeedTrackViewer first with granular calls, fallback to main contract
    let poolInfo: any = {};
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      
      // Get user status
      const status = await viewer.getUserStatus(userAddress);
      const isRootLeader = status.isRootLeader ?? status[3];
      const eligibleForGlobal = status.eligibleForGlobal ?? status[4];
      
      // Get global pool meta
      const globalMeta = await viewer.getGlobalPoolMeta();
      
      poolInfo = {
        isRootLeader,
        eligibleForGlobal,
        hasPersonalPool: false,
        personalPoolIndex: 0,
        personalPoolCount: 0,
        personalPoolSize: BigInt(0),
        personalPoolFilled: BigInt(0),
        showGlobalPool: eligibleForGlobal,
        globalPoolIndex: globalMeta.poolIndex ?? globalMeta[0],
        globalPoolNumber: globalMeta.poolNumber ?? globalMeta[1],
        globalPoolSize: globalMeta.size ?? globalMeta[2],
        globalPoolFilled: globalMeta.filled ?? globalMeta[3],
        assignedRootLeader: ethers.ZeroAddress,
        assignedPoolIndex: 0,
        assignedPoolSize: BigInt(0),
        assignedPoolFilled: BigInt(0)
      };
      
      if (isRootLeader) {
        // Get root leader's personal pool info
        const leaderMeta = await viewer.getRootLeaderPoolMeta(userAddress);
        poolInfo.personalPoolCount = Number(leaderMeta.poolCount ?? leaderMeta[0]);
        poolInfo.hasPersonalPool = poolInfo.personalPoolCount > 0;
        if (poolInfo.hasPersonalPool) {
          poolInfo.personalPoolIndex = Number(leaderMeta.latestPoolIndex ?? leaderMeta[1]);
          poolInfo.personalPoolSize = leaderMeta.latestPoolSize ?? leaderMeta[2];
          poolInfo.personalPoolFilled = leaderMeta.latestPoolFilled ?? leaderMeta[3];
        }
      } else {
        // Get assigned pool for regular user
        const assigned = await viewer.getAssignedPool(userAddress);
        poolInfo.assignedRootLeader = assigned.rootLeader ?? assigned[0];
        poolInfo.assignedPoolIndex = Number(assigned.poolIndex ?? assigned[1]);
        poolInfo.assignedPoolSize = assigned.poolSize ?? assigned[2];
        poolInfo.assignedPoolFilled = assigned.poolFilled ?? assigned[3];
        poolInfo.showGlobalPool = assigned.isGlobalPool ?? assigned[4];
      }
      
      console.log("Using SpeedTrackViewer for getUserCurrentPoolInfo");
    } catch (viewerError) {
      console.log("Viewer not available, trying main contract:", viewerError);
      const speedTrack = await getSpeedTrackReadOnly();
      poolInfo = await speedTrack.getUserCurrentPoolInfo(userAddress);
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
    // Try SpeedTrackViewer first with getUserFinancials, fallback to main contract
    let info: any;
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const financials = await viewer.getUserFinancials(userAddress);
      info = {
        currentPoolIndex: 0, // Not available from getUserFinancials
        currentPoolInvestment: BigInt(0),
        totalInvested: financials.investedAmount ?? financials[0],
        capitalReturned: financials.capitalReturned ?? financials[1],
        activeInvestment: financials.activeInvestment ?? financials[3]
      };
      console.log("Using SpeedTrackViewer for getUserInvestmentInfo");
    } catch (viewerError) {
      console.log("Viewer not available, trying main contract:", viewerError);
      const speedTrack = await getSpeedTrackReadOnly();
      info = await speedTrack.getUserInvestmentInfo(userAddress);
    }
    
    return {
      currentPoolIndex: Number(info.currentPoolIndex || info[0]),
      currentPoolInvestment: safeFormatUnits(info.currentPoolInvestment || info[1], USDT_DECIMALS),
      totalInvested: safeFormatUnits(info.totalInvested || info[2], USDT_DECIMALS),
      capitalReturned: safeFormatUnits(info.capitalReturned || info[3], USDT_DECIMALS),
      activeInvestment: safeFormatUnits(info.activeInvestment || info[4], USDT_DECIMALS)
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
