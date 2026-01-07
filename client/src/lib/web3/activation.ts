import { ethers } from 'ethers';
import { getSpeedTrackContract, getSpeedTrackReadOnly, getSpeedTrackViewerReadOnly, checkUSDTAllowance, approveUSDT } from './contracts';

export interface ActivationData {
  name: string;
  email: string;
  countryCode: string;
  mobileNumber: string;
}

export async function checkAccountActivation(address: string): Promise<boolean> {
  try {
    console.log('📞 Checking activation status for:', address);
    
    // Try SpeedTrackViewer first, fallback to main contract's getUser
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const status = await viewer.getUserStatus(address);
      const isActivated = status.isActivated ?? status[1];
      const activationLevel = Number(status.activationLevel ?? status[2]);
      
      console.log('getUserStatus (viewer) returned:', { isActivated, activationLevel, isRootLeader: status.isRootLeader ?? status[3] });
      console.log(isActivated ? '✅ User IS activated' : '❌ User is NOT activated');
      
      return isActivated;
    } catch (viewerError: any) {
      console.log('Viewer not available, falling back to main contract:', viewerError.shortMessage || viewerError.message);
      
      // Fallback to main contract's getUser
      const speedTrack = await getSpeedTrackReadOnly();
      const userData = await speedTrack.getUser(address);
      const isActivated = userData.isActivated || userData[10]; // isActivated field
      
      console.log('getUser returned isActivated:', isActivated);
      console.log(isActivated ? '✅ User IS activated' : '❌ User is NOT activated');
      
      return isActivated;
    }
  } catch (error: any) {
    console.error('❌ Error checking activation:', error.message);
    
    // If it's a network error, throw it so caller can retry
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.message?.includes('network')) {
      throw error;
    }
    
    return false;
  }
}

export async function activateAccount(levelIndex: number, userAddress: string): Promise<ethers.ContractTransactionResponse> {
  console.log('=== ACTIVATION PROCESS START ===');
  console.log('Level Index:', levelIndex);
  console.log('User Address:', userAddress);
  
  const speedTrack = await getSpeedTrackContract();
  const contractAddress = await speedTrack.getAddress();
  console.log('Using SpeedTrack Contract:', contractAddress);
  
  // Check if already activated
  const isActivated = await checkAccountActivation(userAddress);
  if (isActivated) {
    throw new Error('Account is already activated');
  }
  console.log('✓ User is not activated yet');

  // Get activation fee from contract
  const { getActivationFee } = await import('./systemConfig');
  const feeAmount = await getActivationFee(levelIndex);
  console.log('Activation fee for level', levelIndex, ':', feeAmount, 'USDT');
  
  // ALWAYS approve USDT (with max amount) to ensure it works
  console.log('Requesting USDT approval for unlimited amount...');
  try {
    const approveTx = await approveUSDT(feeAmount);
    console.log('Approval transaction sent:', approveTx.hash);
    console.log('Waiting for approval confirmation...');
    const approvalReceipt = await approveTx.wait();
    console.log('✓ USDT approved! Block:', approvalReceipt?.blockNumber);
    
    // Small delay to ensure blockchain state is updated
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Verify the approval went through
    const newAllowance = await checkUSDTAllowance(userAddress);
    console.log('New allowance after approval:', newAllowance, 'USDT');
    
    if (newAllowance === '0' || parseFloat(newAllowance) < parseFloat(feeAmount)) {
      throw new Error('USDT approval failed. Please try again.');
    }
  } catch (error: any) {
    console.error('Approval error:', error);
    throw new Error(`Failed to approve USDT: ${error.message}`);
  }

  // Call activate function
  console.log('Calling activate function with levelIndex:', levelIndex);
  const tx = await speedTrack.activate(levelIndex);
  console.log('✓ Activation transaction sent:', tx.hash);
  console.log('=== ACTIVATION PROCESS SUCCESS ===');
  
  return tx;
}

export async function completeProfile(data: ActivationData): Promise<ethers.ContractTransactionResponse> {
  const speedTrack = await getSpeedTrackContract();
  return await speedTrack.completeProfile(
    data.name,
    data.email,
    data.countryCode,
    data.mobileNumber
  );
}

export async function getUserDetails(address: string) {
  try {
    console.log('📞 getUserDetails called for:', address);
    const speedTrack = await getSpeedTrackReadOnly();
    
    // Try viewer first for status, fallback to getUser
    let baseInfo: any = null;
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const status = await viewer.getUserStatus(address);
      baseInfo = {
        isRegistered: status.isRegistered ?? status[0],
        isActivated: status.isActivated ?? status[1],
        activationLevel: status.activationLevel ?? status[2],
        referrer: ethers.ZeroAddress, // Not returned by getUserStatus
        referrerType: 0,
        isRootLeader: status.isRootLeader ?? status[3]
      };
    } catch (viewerError) {
      console.log('Viewer not available for status, using getUser fallback');
      const userData = await speedTrack.getUser(address);
      const referrer = userData.referrer || userData[3];
      const isRootLeader = userData.isRootLeader || userData[4];
      baseInfo = {
        isRegistered: referrer !== ethers.ZeroAddress || isRootLeader,
        isActivated: userData.isActivated || userData[10],
        activationLevel: userData.activationLevel || userData[2],
        referrer: referrer,
        referrerType: 0,
        isRootLeader: isRootLeader
      };
    }
    
    if (!baseInfo.isRegistered) {
      console.log('❌ User not registered');
      throw new Error('User not registered');
    }
    
    console.log('✅ User is registered');
    
    // Get full user data using getUser
    const userData = await speedTrack.getUser(address);
    
    // Get profile data (name, email, countryCode, mobileNumber) from getUserProfile
    let countryCode = '';
    let mobileNumber = '';
    try {
      const profileData = await speedTrack.getUserProfile(address);
      countryCode = profileData.countryCode || profileData[2] || '';
      mobileNumber = profileData.mobileNumber || profileData[3] || '';
    } catch (profileError) {
      console.log('getUserProfile not available, using fallback');
    }
    
    const result = {
      name: userData.name || userData[0] || '',
      email: userData.email || userData[1] || '',
      countryCode: countryCode,
      mobileNumber: countryCode && mobileNumber ? `${countryCode}${mobileNumber}` : mobileNumber,
      activationLevel: Number(baseInfo.activationLevel).toString(),
      referrer: baseInfo.referrer,
      referrerType: Number(baseInfo.referrerType),
      isRootLeader: baseInfo.isRootLeader,
      profileCompleted: userData.profileCompleted ?? userData[11] ?? false,
      investedAmount: ethers.formatUnits(userData.investedAmount || userData[5] || 0, 18),
      capitalReturned: ethers.formatUnits(userData.capitalReturned || userData[6] || 0, 18),
      virtualROIBalance: ethers.formatUnits(userData.virtualROIBalance || userData[7] || 0, 18),
      rewardPoints: '0',
      uid: '0',
      isRegistered: true,
      isActivated: baseInfo.isActivated,
      eligibleForGlobal: userData.eligibleForGlobal ?? userData[9] ?? false
    };
    
    console.log('✅ getUserDetails returning:', result);
    return result;
  } catch (error: any) {
    console.error('❌ Error in getUserDetails:', error);
    
    // If it's a network error, throw it so caller can retry
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.message?.includes('network')) {
      throw new Error('Network error - please retry');
    }
    
    // Check if it's a "not registered" error
    if (error.message === 'User not registered') {
      throw error;
    }
    
    console.error('Error fetching user details:', error);
    throw new Error('Failed to fetch user details');
  }
}

export async function getUserId(address: string): Promise<string> {
  try {
    console.log('📞 Getting user ID for address:', address);
    
    // Try viewer first, fallback to getUser
    let isRegistered = false;
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const status = await viewer.getUserStatus(address);
      isRegistered = status.isRegistered ?? status[0];
    } catch (viewerError) {
      const speedTrack = await getSpeedTrackReadOnly();
      const userData = await speedTrack.getUser(address);
      const referrer = userData.referrer || userData[3];
      const isRootLeader = userData.isRootLeader || userData[4];
      isRegistered = referrer !== ethers.ZeroAddress || isRootLeader;
    }
    
    console.log('✅ isRegistered:', isRegistered);
    return isRegistered ? '1' : '0';
  } catch (error: any) {
    console.error('❌ Error in getUserId:', error);
    
    // If it's a network error, throw it so caller can retry
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.message?.includes('network')) {
      throw new Error('Network error - please retry');
    }
    
    // For other errors, return '0' (user not registered)
    return '0';
  }
}

export async function getUserById(userId: number): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    // Use the public idToUser mapping instead of getUserById function
    const address = await speedTrack.idToUser(userId);
    return address;
  } catch (error) {
    return ethers.ZeroAddress;
  }
}

export async function getActivationFee(levelIndex: number): Promise<string> {
  // Import from systemConfig to get from contract
  const { getActivationFee: getContractFee } = await import('./systemConfig');
  return await getContractFee(levelIndex);
}

export async function isUserRegistered(address: string): Promise<boolean> {
  try {
    console.log('📞 Checking if user is registered:', address);
    
    // Try viewer first, fallback to getUser
    let isRegistered = false;
    try {
      const viewer = await getSpeedTrackViewerReadOnly();
      const status = await viewer.getUserStatus(address);
      isRegistered = status.isRegistered ?? status[0];
      console.log('getUserStatus (viewer) returned:', { isRegistered, isRootLeader: status.isRootLeader ?? status[3] });
    } catch (viewerError: any) {
      console.log('Viewer not available, falling back to getUser:', viewerError.shortMessage || viewerError.message);
      const speedTrack = await getSpeedTrackReadOnly();
      const userData = await speedTrack.getUser(address);
      const referrer = userData.referrer || userData[3];
      const isRootLeader = userData.isRootLeader || userData[4];
      isRegistered = referrer !== ethers.ZeroAddress || isRootLeader;
      console.log('getUser returned:', { referrer, isRootLeader, isRegistered });
    }
    
    if (isRegistered) {
      console.log('✅ User IS registered');
      return true;
    }
    
    console.log('❌ User is NOT registered');
    return false;
  } catch (error: any) {
    console.error('❌ Error checking registration:', error.message);
    
    // If network error, throw it for retry
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.message?.includes('network')) {
      throw error;
    }
    
    return false;
  }
}
