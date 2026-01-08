import { ethers } from 'ethers';
import { getSpeedTrackContract, getSpeedTrackReadOnly, getUSDTContract } from './contracts';
import { CONTRACTS, USDT_DECIMALS } from './config';
import { parseContractError } from './errorParser';

export async function getVirtualBalance(address: string): Promise<string> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const balance = await contract.virtualBalance(address);
    return ethers.formatUnits(balance, USDT_DECIMALS);
  } catch (error: any) {
    console.error('Error getting virtual balance:', error);
    return '0';
  }
}

export async function calculateWithdrawal(amount: string): Promise<{ fee: string; netAmount: string }> {
  try {
    const contract = await getSpeedTrackReadOnly();
    const amountWei = ethers.parseUnits(amount, USDT_DECIMALS);
    const [fee, netAmount] = await contract.calculateWithdrawal(amountWei);
    return {
      fee: ethers.formatUnits(fee, USDT_DECIMALS),
      netAmount: ethers.formatUnits(netAmount, USDT_DECIMALS)
    };
  } catch (error: any) {
    console.error('Error calculating withdrawal:', error);
    const feeAmount = parseFloat(amount) * 0.10;
    return {
      fee: feeAmount.toFixed(2),
      netAmount: (parseFloat(amount) - feeAmount).toFixed(2)
    };
  }
}

export async function depositToVirtualWallet(amount: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const speedTrackContract = await getSpeedTrackContract();
    const usdtContract = await getUSDTContract();
    const amountWei = ethers.parseUnits(amount, USDT_DECIMALS);
    
    console.log('Checking USDT allowance for deposit...');
    const signer = speedTrackContract.runner as ethers.Signer;
    const signerAddress = await signer.getAddress();
    const currentAllowance = await usdtContract.allowance(signerAddress, CONTRACTS.SPEEDTRACK);
    
    if (currentAllowance < amountWei) {
      console.log('Approving USDT for deposit...');
      const approveTx = await usdtContract.approve(CONTRACTS.SPEEDTRACK, amountWei);
      await approveTx.wait();
      console.log('USDT approved for deposit');
    }
    
    console.log('Depositing to virtual wallet...');
    const tx = await speedTrackContract.deposit(amountWei);
    const receipt = await tx.wait();
    
    console.log('Deposit successful:', receipt.hash);
    return { success: true, txHash: receipt.hash };
  } catch (error: any) {
    console.error('Deposit error:', error);
    const parsedError = parseContractError(error);
    return { success: false, error: parsedError };
  }
}

export async function withdrawFromVirtualWallet(amount: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const contract = await getSpeedTrackContract();
    const amountWei = ethers.parseUnits(amount, USDT_DECIMALS);
    
    console.log('Withdrawing from virtual wallet...');
    const tx = await contract.withdraw(amountWei);
    const receipt = await tx.wait();
    
    console.log('Withdrawal successful:', receipt.hash);
    return { success: true, txHash: receipt.hash };
  } catch (error: any) {
    console.error('Withdrawal error:', error);
    const parsedError = parseContractError(error);
    return { success: false, error: parsedError };
  }
}

export interface WalletTransaction {
  type: 'deposit' | 'withdraw' | 'refund' | 'level_income' | 'roi_claim' | 'bonus';
  amount: string;
  timestamp: number;
  txHash?: string;
}

export async function getWalletTransactions(address: string): Promise<WalletTransaction[]> {
  try {
    const { getSpeedTrackViewerReadOnly } = await import('./contracts');
    const viewer = await getSpeedTrackViewerReadOnly();
    const txRecords = await viewer.getUserTxRecords(address);
    
    const transactions: WalletTransaction[] = [];
    
    for (const record of txRecords) {
      const txType = Number(record.txType);
      let type: WalletTransaction['type'] = 'deposit';
      
      switch (txType) {
        case 1:
          type = 'refund';
          break;
        case 2:
          type = 'level_income';
          break;
        case 3:
          type = 'roi_claim';
          break;
        case 5:
          type = 'deposit';
          break;
        case 6:
          type = 'withdraw';
          break;
        default:
          continue;
      }
      
      transactions.push({
        type,
        amount: ethers.formatUnits(record.amount, USDT_DECIMALS),
        timestamp: Number(record.timestamp)
      });
    }
    
    return transactions.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error: any) {
    console.error('Error getting wallet transactions:', error);
    return [];
  }
}
