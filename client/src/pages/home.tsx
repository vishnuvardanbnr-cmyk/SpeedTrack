import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import Header from "@/components/speedtrack/layout/Header";
import Hero from "@/components/speedtrack/sections/Hero";
import About from "@/components/speedtrack/sections/About";
import JoinNow from "@/components/speedtrack/sections/JoinNow";
import RegistrationModal from "@/components/speedtrack/modals/RegistrationModal";

function useSearchParams() {
  const [location] = useLocation();
  return new URLSearchParams(window.location.search);
}

// Get referral code from URL immediately (before component renders)
function getRefCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('ref');
}

export default function Home() {
  const searchParams = useSearchParams();
  const [, setLocation] = useLocation();
  const { account, isConnected } = useWeb3();
  
  // Initialize referral code from URL immediately
  const initialRefCode = getRefCodeFromUrl();
  const [showRegisterModal, setShowRegisterModal] = useState(!!initialRefCode);
  const [referralCodeFromUrl, setReferralCodeFromUrl] = useState<string | null>(initialRefCode);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [userStatus, setUserStatus] = useState<{
    isRegistered: boolean;
    isActivated: boolean;
    isProfileComplete: boolean;
  }>({ isRegistered: false, isActivated: false, isProfileComplete: false });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Read URL params directly (not from hook) to ensure fresh values
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    const refAddress = urlParams.get('address');
    
    // Check if there's already a pending code (from /ref/ redirect)
    const existingPendingCode = localStorage.getItem('pendingReferralCode');
    
    console.log('🔗 URL Analysis:');
    console.log('  - Full URL:', window.location.href);
    console.log('  - Search params:', window.location.search);
    console.log('  - ref param from URL:', refCode);
    console.log('  - existing pendingReferralCode:', existingPendingCode);
    
    // Only clear if we have a new ref from URL (not if coming from /ref/ redirect)
    if (refCode) {
      localStorage.removeItem('speedtrack_referral_code');
      localStorage.removeItem('pendingReferralCode');
    }
    
    // Use URL param first, then fall back to existing localStorage value
    const finalRefCode = refCode || existingPendingCode;
    
    if (refCode) {
      console.log('✅ Referral code detected in URL:', refCode);
      localStorage.setItem('pendingReferralCode', refCode);
      setReferralCodeFromUrl(refCode);
    } else if (existingPendingCode) {
      console.log('✅ Using existing referral code from /ref/ redirect:', existingPendingCode);
      setReferralCodeFromUrl(existingPendingCode);
    }
    
    if (finalRefCode) {
      // Auto-open registration modal
      console.log('📝 Auto-opening registration modal with referral:', finalRefCode);
      setShowRegisterModal(true);
    }
    
    if (refAddress) {
      console.log('Referral address detected in URL:', refAddress);
      localStorage.setItem('pendingLeaderAddress', refAddress);
    }
  }, []);

  useEffect(() => {
    async function checkUserStatus() {
      if (!account || !isConnected || isCheckingStatus) {
        return;
      }
      
      const wantsToRegister = searchParams.get('register') === 'true';
      const wantsToActivate = searchParams.get('activate') === 'true';
      const wantsToCompleteProfile = searchParams.get('complete-profile') === 'true';
      
      setIsCheckingStatus(true);
      
      try {
        const { checkAccountActivation, getUserDetails, isUserRegistered } = await import('@/lib/web3/activation');
        
        const isRegistered = await isUserRegistered(account);
        
        let isActivated = false;
        try {
          isActivated = await checkAccountActivation(account);
        } catch (activationError) {
          console.log('Error checking activation:', activationError);
        }
        
        let profileCompleted = false;
        if (isActivated) {
          const userDetails = await getUserDetails(account);
          profileCompleted = userDetails.profileCompleted;
        }
        
        setUserStatus({
          isRegistered,
          isActivated,
          isProfileComplete: profileCompleted
        });

        // User flow: Not registered → show registration modal
        if (!isRegistered) {
          setShowRegisterModal(true);
          return;
        }

        // User is registered - close any open registration modal
        setShowRegisterModal(false);

        // User flow: Registered but not activated → redirect to activation page
        if (isRegistered && !isActivated) {
          console.log('User is registered but not activated - redirecting to /activate');
          setLocation('/activate');
          return;
        }

        // User flow: Registered and activated → redirect to dashboard
        if (isRegistered && isActivated) {
          console.log('User is registered and activated - redirecting to /dashboard');
          setLocation('/dashboard');
          return;
        }

      } catch (error) {
        console.error('Error checking user status:', error);
        if (wantsToRegister && !userStatus.isRegistered) {
          setShowRegisterModal(true);
        }
      } finally {
        setIsCheckingStatus(false);
      }
    }

    checkUserStatus();
  }, [account, isConnected]);

  return (
    <main>
      <Header />
      <Hero />
      <About />
      <JoinNow />

      <RegistrationModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSuccess={async () => {
          setShowRegisterModal(false);
          await new Promise(resolve => setTimeout(resolve, 2000));
          setLocation('/activate');
        }}
        initialReferralCode={referralCodeFromUrl}
      />

      {isConnected && userStatus.isRegistered && !userStatus.isActivated && !isCheckingStatus && (
        <div className="fixed bottom-6 right-6 z-40 animate-slide-in-right">
          <button
            onClick={() => setLocation('/activate')}
            className="bg-gradient-to-r from-neon-blue to-electric-purple rounded-2xl shadow-2xl hover:shadow-neon-blue/50 transition-all duration-300 flex items-center gap-3 px-6 py-4 group hover:scale-105"
            data-testid="button-activate-banner"
          >
            <div className="relative">
              <i className="fas fa-rocket text-dark-primary text-3xl group-hover:animate-bounce"></i>
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-pulse">
                !
              </span>
            </div>
            <div className="text-left">
              <p className="text-dark-primary font-bold text-sm">Registration Complete!</p>
              <p className="text-dark-primary/90 text-xs">Activate Now</p>
            </div>
          </button>
        </div>
      )}
    </main>
  );
}
