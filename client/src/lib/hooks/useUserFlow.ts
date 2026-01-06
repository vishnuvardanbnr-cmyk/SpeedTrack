import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { useWeb3 } from '@/lib/web3/Web3Context';
import { checkAccountActivation, getUserDetails, isUserRegistered } from '@/lib/web3/activation';

interface UserFlowState {
  isLoading: boolean;
  isConnected: boolean;
  isRegistered: boolean;
  isActivated: boolean;
  isProfileComplete: boolean;
  canAccessDashboard: boolean;
  getStepMessage: () => string;
  getNextAction: () => { label: string; action: () => void } | null;
}

export function useUserFlow(): UserFlowState {
  const [, setLocation] = useLocation();
  const { account, isConnected } = useWeb3();
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [isProfileComplete, setIsProfileComplete] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      if (!account || !isConnected) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        
        const registered = await isUserRegistered(account);
        setIsRegistered(registered);

        if (registered) {
          const activated = await checkAccountActivation(account);
          setIsActivated(activated);

          if (activated) {
            const userDetails = await getUserDetails(account);
            setIsProfileComplete(userDetails.profileCompleted);
          }
        }
      } catch (error) {
        console.error('Error checking user flow status:', error);
      } finally {
        setIsLoading(false);
      }
    }

    checkStatus();
  }, [account, isConnected]);

  const canAccessDashboard = isConnected && isRegistered && isActivated;

  const getStepMessage = useCallback(() => {
    if (!isConnected) return 'Please connect your wallet to continue.';
    if (!isRegistered) return 'You need to register your account first.';
    if (!isActivated) return 'Please activate your account to access the dashboard.';
    if (!isProfileComplete) return 'Complete your profile to unlock all features.';
    return 'You have full access!';
  }, [isConnected, isRegistered, isActivated, isProfileComplete]);

  const getNextAction = useCallback((): { label: string; action: () => void } | null => {
    if (!isConnected) {
      return null;
    }
    if (!isRegistered) {
      return {
        label: 'Register Now',
        action: () => setLocation('/?register=true')
      };
    }
    if (!isActivated) {
      return {
        label: 'Activate Account',
        action: () => setLocation('/activate')
      };
    }
    if (!isProfileComplete) {
      return {
        label: 'Complete Profile',
        action: () => setLocation('/profile')
      };
    }
    return null;
  }, [isConnected, isRegistered, isActivated, isProfileComplete, setLocation]);

  return {
    isLoading,
    isConnected,
    isRegistered,
    isActivated,
    isProfileComplete,
    canAccessDashboard,
    getStepMessage,
    getNextAction
  };
}
