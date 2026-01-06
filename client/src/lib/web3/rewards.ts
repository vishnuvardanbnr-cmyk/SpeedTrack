import { ethers } from 'ethers';
import { getSpeedTrackContract, getSpeedTrackReadOnly, getSTTokenReadOnly } from './contracts';
import { USDT_DECIMALS, ST_DECIMALS } from './config';

export async function getClaimableROI(userAddress: string): Promise<string> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        // getUser returns: name[0], email[1], activationLevel[2], referrer[3], isRootLeader[4], 
        // investedAmount[5], capitalReturned[6], virtualROIBalance[7], totalROIDistributed[8],
        // eligibleForGlobal[9], isActivated[10], profileCompleted[11]
        const userData = await speedTrack.getUser(userAddress);
        
        // Access virtualROIBalance (index 7) - this is the claimable amount
        let virtualROI: bigint;
        if (userData.virtualROIBalance !== undefined) {
            virtualROI = userData.virtualROIBalance;
        } else if (Array.isArray(userData) && userData.length > 7) {
            virtualROI = userData[7];
        } else {
            virtualROI = BigInt(0);
        }
        
        return virtualROI && virtualROI > 0 ? ethers.formatUnits(virtualROI, USDT_DECIMALS) : '0';
    } catch (error) {
        console.error('Error fetching claimable ROI:', error);
        return '0';
    }
}

export async function getPendingDailyROI(userAddress: string): Promise<string> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const roi = await speedTrack.getPendingDailyROI(userAddress);
        return ethers.formatUnits(roi, USDT_DECIMALS);
    } catch (error) {
        return '0';
    }
}

export async function claimROI(): Promise<ethers.ContractTransactionResponse> {
    const speedTrack = await getSpeedTrackContract();
    return await speedTrack.claimROI();
}

export async function getTotalLevelIncome(userAddress: string): Promise<string> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const levelIncome = await speedTrack.getTotalLevelIncome(userAddress);
        return levelIncome ? ethers.formatUnits(levelIncome, USDT_DECIMALS) : '0';
    } catch (error) {
        console.error('Error fetching total level income:', error);
        return '0';
    }
}

export async function getTotalCapitalReturned(userAddress: string): Promise<string> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const capital = await speedTrack.getTotalCapitalReturned(userAddress);
        return ethers.formatUnits(capital, USDT_DECIMALS);
    } catch (error) {
        return '0';
    }
}

export async function getTotalSTRewarded(userAddress: string): Promise<string> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const stReward = await speedTrack.getTotalSTRewarded(userAddress);
        return ethers.formatUnits(stReward, USDT_DECIMALS);
    } catch (error) {
        return '0';
    }
}

export async function getTotalSTReceivedFromContract(userAddress: string): Promise<string> {
    try {
        const stToken = await getSTTokenReadOnly();
        const totalReceived = await stToken.getTotalReceivedByUser(userAddress);
        return ethers.formatUnits(totalReceived, ST_DECIMALS);
    } catch (error) {
        console.error('Error fetching ST tokens received:', error);
        return '0';
    }
}

export interface STTokenTransfer {
    amount: string;      // ST token amount
    usdtAmount: string;  // USDT amount invested that generated this ST reward
    timestamp: number;
    from: string;
    type: number; // 0 = mint, 1 = transfer, 2 = burn
}

export async function getSTTokenTransferHistory(userAddress: string, start: number = 0, limit: number = 20): Promise<STTokenTransfer[]> {
    try {
        const stToken = await getSTTokenReadOnly();
        const result = await stToken.getUserTransferHistory(userAddress, start, limit);
        
        const transfers: STTokenTransfer[] = [];
        // Contract returns: usdtAmounts, stAmounts, timestamps, types
        const usdtAmounts = result.usdtAmounts || result[0] || [];
        const stAmounts = result.stAmounts || result[1] || [];
        const timestamps = result.timestamps || result[2] || [];
        const types = result.types || result[3] || [];
        
        for (let i = 0; i < stAmounts.length; i++) {
            transfers.push({
                amount: ethers.formatUnits(stAmounts[i], ST_DECIMALS),
                usdtAmount: ethers.formatUnits(usdtAmounts[i], USDT_DECIMALS),
                timestamp: Number(timestamps[i]),
                from: '', // Not provided by this contract function
                type: Number(types[i])
            });
        }
        
        return transfers;
    } catch (error) {
        console.error('Error fetching ST token transfer history:', error);
        return [];
    }
}

export async function getRecentSTTransfers(userAddress: string, count: number = 10): Promise<STTokenTransfer[]> {
    try {
        const stToken = await getSTTokenReadOnly();
        const result = await stToken.getRecentTransfers(userAddress, count);
        
        const transfers: STTokenTransfer[] = [];
        // Contract returns: usdtAmounts, stAmounts, timestamps, types
        const usdtAmounts = result.usdtAmounts || result[0] || [];
        const stAmounts = result.stAmounts || result[1] || [];
        const timestamps = result.timestamps || result[2] || [];
        const types = result.types || result[3] || [];
        
        for (let i = 0; i < stAmounts.length; i++) {
            transfers.push({
                amount: ethers.formatUnits(stAmounts[i], ST_DECIMALS),
                usdtAmount: ethers.formatUnits(usdtAmounts[i], USDT_DECIMALS),
                timestamp: Number(timestamps[i]),
                from: '', // Not provided by this contract function
                type: Number(types[i])
            });
        }
        
        return transfers.reverse(); // Most recent first
    } catch (error) {
        console.error('Error fetching recent ST transfers:', error);
        return [];
    }
}

export async function getROITotals(userAddress: string): Promise<{ credited: string; claimed: string }> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const totals = await speedTrack.getROITotals(userAddress);
        return {
            credited: totals.credited ? ethers.formatUnits(totals.credited, USDT_DECIMALS) : '0',
            claimed: totals.claimed ? ethers.formatUnits(totals.claimed, USDT_DECIMALS) : '0'
        };
    } catch (error) {
        console.error('Error fetching ROI totals:', error);
        return { credited: '0', claimed: '0' };
    }
}

export async function getLevelPercentages(): Promise<number[]> {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const percentages: number[] = [];
        for (let i = 0; i < 10; i++) {
            const pct = await speedTrack.levelPercents(i);
            // Contract stores in basis points (4000 = 40%), convert to percentage
            percentages.push(Number(pct) / 100);
        }
        return percentages;
    } catch (error) {
        return [40, 20, 10, 4, 2, 2, 2, 2, 2, 2];
    }
}

export async function getConstants() {
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        const [dailyROI, levelIncome, capitalReturn, reserve, reward, stLiquidity] = await Promise.all([
            speedTrack.DAILY_ROI_PCT(),
            speedTrack.LEVEL_INCOME_PCT(),
            speedTrack.CAPITAL_RETURN_PCT(),
            speedTrack.RESERVE_PCT(),
            speedTrack.REWARD_PCT(),
            speedTrack.ST_LIQUIDITY_PCT()
        ]);
        
        return {
            dailyROIPct: Number(dailyROI),
            levelIncomePct: Number(levelIncome),
            capitalReturnPct: Number(capitalReturn),
            reservePct: Number(reserve),
            rewardPct: Number(reward),
            stLiquidityPct: Number(stLiquidity)
        };
    } catch (error) {
        return {
            dailyROIPct: 50,
            levelIncomePct: 30,
            capitalReturnPct: 200,
            reservePct: 5,
            rewardPct: 5,
            stLiquidityPct: 10
        };
    }
}

export interface RewardSummary {
    dailyReward: string;
    totalEarned: string;
    availableToClaim: string;
    levelIncome: string;
    capitalReturned: string;
    investedAmount: string;
    stRewarded: string;
    rewardPoints: string;
}

// Cache for reward summary
const rewardSummaryCache = new Map<string, { data: RewardSummary; timestamp: number }>();
const REWARD_CACHE_DURATION = 20000; // 20 seconds

export async function getRewardSummary(userAddress: string): Promise<RewardSummary> {
    // Check cache
    const cached = rewardSummaryCache.get(userAddress.toLowerCase());
    if (cached && Date.now() - cached.timestamp < REWARD_CACHE_DURATION) {
        return cached.data;
    }
    
    try {
        const speedTrack = await getSpeedTrackReadOnly();
        
        // Use getUser function which returns all user data
        // Returns: name[0], email[1], activationLevel[2], referrer[3], isRootLeader[4],
        // investedAmount[5], capitalReturned[6], virtualROIBalance[7], totalROIDistributed[8],
        // eligibleForGlobal[9], isActivated[10], profileCompleted[11]
        const userData = await speedTrack.getUser(userAddress).catch(() => null);
        
        if (!userData) {
            const result = {
                dailyReward: '0',
                totalEarned: '0',
                availableToClaim: '0',
                levelIncome: '0',
                capitalReturned: '0',
                investedAmount: '0',
                stRewarded: '0',
                rewardPoints: '0'
            };
            rewardSummaryCache.set(userAddress.toLowerCase(), { data: result, timestamp: Date.now() });
            return result;
        }

        // Safely extract values with proper type handling for both object and array access
        const extractBigInt = (obj: any, key: string, index: number): bigint => {
            if (obj[key] !== undefined) return BigInt(obj[key]);
            if (Array.isArray(obj) && obj.length > index) return BigInt(obj[index]);
            return BigInt(0);
        };

        const investedAmount = extractBigInt(userData, 'investedAmount', 5);
        const capitalReturned = extractBigInt(userData, 'capitalReturned', 6);
        const virtualROI = extractBigInt(userData, 'virtualROIBalance', 7);
        const totalROI = extractBigInt(userData, 'totalROIDistributed', 8);
        // Reward points = 5% of total invested amount (not stored in contract, calculated)
        const rewardPoints = (investedAmount * BigInt(5)) / BigInt(100);

        // Calculate daily reward estimate (0.3% of active investment per day)
        const activeInvestment = investedAmount - capitalReturned;
        const dailyRewardEstimate = activeInvestment > 0 ? (activeInvestment * BigInt(3)) / BigInt(1000) : BigInt(0);

        // Fetch level income from contract (ST tokens not tracked in contract, only via events)
        let levelIncomeValue = '0';
        try {
            const levelIncomeResult = await speedTrack.getTotalLevelIncome(userAddress);
            console.log('getTotalLevelIncome result:', levelIncomeResult);
            levelIncomeValue = levelIncomeResult ? safeFormatUnits(levelIncomeResult, USDT_DECIMALS) : '0';
        } catch (e) {
            console.error('Error fetching level income:', e);
        }
        // Get ST tokens from the new ST Token contract
        let stRewardedValue = '0';
        try {
            const stToken = await getSTTokenReadOnly();
            const stReceived = await stToken.getTotalReceivedByUser(userAddress);
            stRewardedValue = stReceived ? safeFormatUnits(stReceived, 18) : '0';
        } catch (e) {
            console.error('Error fetching ST tokens received:', e);
        }

        const result = {
            dailyReward: safeFormatUnits(dailyRewardEstimate, USDT_DECIMALS),
            totalEarned: safeFormatUnits(totalROI, USDT_DECIMALS),
            availableToClaim: safeFormatUnits(virtualROI, USDT_DECIMALS),
            levelIncome: levelIncomeValue,
            capitalReturned: safeFormatUnits(capitalReturned, USDT_DECIMALS),
            investedAmount: safeFormatUnits(investedAmount, USDT_DECIMALS),
            stRewarded: stRewardedValue,
            rewardPoints: safeFormatUnits(rewardPoints, USDT_DECIMALS)
        };
        
        // Cache result
        rewardSummaryCache.set(userAddress.toLowerCase(), { data: result, timestamp: Date.now() });
        
        return result;
    } catch (error) {
        console.error('Error fetching reward summary:', error);
        return {
            dailyReward: '0',
            totalEarned: '0',
            availableToClaim: '0',
            levelIncome: '0',
            capitalReturned: '0',
            investedAmount: '0',
            stRewarded: '0',
            rewardPoints: '0'
        };
    }
}

// Helper function for safe formatting
function safeFormatUnits(value: any, decimals: number): string {
    try {
        if (!value || value === null || value === undefined) return '0';
        return ethers.formatUnits(value, decimals);
    } catch {
        return '0';
    }
}
