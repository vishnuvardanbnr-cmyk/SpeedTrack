import { ethers } from 'ethers';
import { getSpeedTrackContract, getSpeedTrackReadOnly } from './contracts';

export interface RegistrationData {
  referralCode: string;
  leaderAddress: string;
}

export async function registerUser(data: RegistrationData): Promise<ethers.ContractTransactionResponse> {
  console.log('=== REGISTRATION PROCESS START ===');
  
  // Step 1: Get contract instance
  console.log('Step 1: Getting SpeedTrack contract...');
  const speedTrack = await getSpeedTrackContract();
  const contractAddress = await speedTrack.getAddress();
  console.log('✓ Contract address:', contractAddress);
  
  // Step 2: Get signer and user address
  console.log('Step 2: Getting signer...');
  const signer = speedTrack.runner as ethers.Signer;
  const userAddress = await signer.getAddress();
  console.log('✓ User address:', userAddress);
  
  // Step 3: Prepare parameters - new contract uses register(referralCode, name, email)
  console.log('Step 3: Preparing parameters...');
  
  // Keep original case - contract uses case-sensitive comparison
  // Admin code is "SpeedTrack" (mixed case), but also check for common variations
  let referralCode = data.referralCode.trim();
  
  // Handle common admin code variations - contract expects exactly "SpeedTrack"
  if (referralCode.toUpperCase() === 'SPEEDTRACK') {
    referralCode = 'SpeedTrack';  // Exact case the contract expects
  }
  
  console.log('  - Referral Code:', referralCode);
  
  // New contract: register(string _referralCode, string _name, string _email)
  const name = '';  // Name can be set later via completeProfile
  const email = ''; // Email can be set later via completeProfile
  
  console.log('✓ Final parameters:');
  console.log('    - _referralCode:', referralCode);
  console.log('    - _name:', name);
  console.log('    - _email:', email);

  // Log contract address for debugging
  console.log('Using SpeedTrack Contract:', contractAddress);

  try {
    // Step 4: Call register function with new signature
    console.log('Step 4: Calling register function...');
    console.log('  Function: register(string _referralCode, string _name, string _email)');
    
    const tx = await speedTrack.register(
      referralCode,
      name,
      email
    );
    
    console.log('✓ Transaction sent!');
    console.log('  Transaction hash:', tx.hash);
    console.log('  From:', tx.from);
    console.log('  To:', tx.to);
    console.log('  View on BSCScan:', `https://testnet.bscscan.com/tx/${tx.hash}`);
    console.log('=== REGISTRATION PROCESS SUCCESS ===');
    console.log('⚠️  IMPORTANT: Wait for transaction confirmation before proceeding');
    console.log('⚠️  Check transaction status on BSCScan using the link above');
    
    return tx;
  } catch (error: any) {
    console.error('=== REGISTRATION PROCESS FAILED ===');
    console.error('Error:', error);
    
    // Extract error details
    if (error.reason) {
      console.error('Reason:', error.reason);
    }
    if (error.data) {
      console.error('Data:', error.data);
    }
    
    throw error;
  }
}

export async function isUserRegistered(address: string): Promise<boolean> {
  try {
    console.log('Checking registration for address:', address);
    const speedTrack = await getSpeedTrackReadOnly();
    
    // Use getUser to check registration - user is registered if they have a referrer or are a root leader
    try {
      const userData = await speedTrack.getUser(address);
      const referrer = userData.referrer || userData[3]; // referrer field
      const isRootLeader = userData.isRootLeader || userData[4]; // isRootLeader field
      
      const isRegistered = referrer !== '0x0000000000000000000000000000000000000000' || isRootLeader;
      
      console.log('getUser returned:', { referrer, isRootLeader, isRegistered });
      
      if (isRegistered) {
        console.log('✅ User IS registered');
        return true;
      }
      
      console.log('❌ User is NOT registered');
      return false;
    } catch (userError: any) {
      console.log('getUser threw error:', userError.shortMessage || userError.message);
      return false;
    }
  } catch (error) {
    console.error('Error checking registration:', error);
    return false;
  }
}

export async function getAdminReferralCode(): Promise<string> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    return await speedTrack.ADMIN_REFERRAL_CODE();
  } catch {
    return 'ADMIN';
  }
}

export async function testContractConnection(): Promise<{ success: boolean; details: any }> {
  try {
    console.log('=== TESTING CONTRACT CONNECTION ===');
    
    const speedTrack = await getSpeedTrackReadOnly();
    const contractAddress = await speedTrack.getAddress();
    
    console.log('✓ Contract address:', contractAddress);
    
    // Test if register function exists
    const hasRegisterFunction = typeof speedTrack.register === 'function';
    console.log('✓ register() function exists:', hasRegisterFunction);
    
    // Test reading a simple value
    try {
      const adminCode = await speedTrack.ADMIN_REFERRAL_CODE();
      console.log('✓ Can read ADMIN_REFERRAL_CODE:', adminCode);
    } catch (e) {
      console.log('⚠ Could not read ADMIN_REFERRAL_CODE (might not exist in contract)');
    }
    
    // Get contract interface info
    const fragment = speedTrack.interface.getFunction('register');
    console.log('✓ Register function signature:', fragment?.format());
    
    console.log('=== CONTRACT CONNECTION TEST PASSED ===');
    
    return {
      success: true,
      details: {
        contractAddress,
        hasRegisterFunction,
        registerSignature: fragment?.format()
      }
    };
  } catch (error: any) {
    console.error('=== CONTRACT CONNECTION TEST FAILED ===');
    console.error('Error:', error.message);
    return {
      success: false,
      details: { error: error.message }
    };
  }
}

export async function validateReferralCode(referralCode: string): Promise<{ valid: boolean; message: string; referrerAddress?: string }> {
  try {
    const speedTrack = await getSpeedTrackReadOnly();
    
    // Check if it's the admin code
    const adminCode = await getAdminReferralCode();
    if (referralCode.toUpperCase() === adminCode.toUpperCase()) {
      // For admin code, use zero address (first time registration)
      return { 
        valid: true, 
        message: 'Admin referral code detected',
        referrerAddress: ethers.ZeroAddress
      };
    }
    
    // Try to get user by ID (if referral code is a number)
    if (/^\d+$/.test(referralCode)) {
      try {
        const userId = parseInt(referralCode);
        // Use the public idToUser mapping instead of getUserById function
        const referrerAddress = await speedTrack.idToUser(userId);
        
        if (referrerAddress && referrerAddress !== ethers.ZeroAddress) {
          // Verify the user is actually registered using the public userId mapping
          const referrerId = await speedTrack.userId(referrerAddress);
          if (Number(referrerId) > 0) {
            return {
              valid: true,
              message: 'Valid referral code',
              referrerAddress
            };
          }
        }
      } catch (error) {
        console.error('Error checking user by ID:', error);
      }
    }
    
    return {
      valid: false,
      message: 'Referral code not found. Please verify the code with your referrer.'
    };
  } catch (error) {
    console.error('Error validating referral code:', error);
    return {
      valid: false,
      message: 'Unable to validate referral code. Please try again.'
    };
  }
}
