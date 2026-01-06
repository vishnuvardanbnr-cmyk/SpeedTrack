

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getUserDetails } from "@/lib/web3/activation";
import ProfileHeader from "@/components/speedtrack/sections/profile/ProfileHeader";
import PersonalInfo from "@/components/speedtrack/sections/profile/PersonalInfo";
import WalletInfo from "@/components/speedtrack/sections/profile/WalletInfo";
import QRModal from "@/components/speedtrack/modals/QRModal";
import PasswordModal from "@/components/speedtrack/modals/PasswordModal";
import ProfileCompleteModal from "@/components/speedtrack/modals/ProfileCompleteModal";
import BottomNav from "@/components/speedtrack/layout/BottomNav";

export default function ProfilePage() {
  const [, setLocation] = useLocation();
  const { account, isConnected } = useWeb3();
  const [isEditMode, setIsEditMode] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showProfileCompleteModal, setShowProfileCompleteModal] = useState(false);

  // Check if profile is complete on mount
  useEffect(() => {
    async function checkProfileCompletion() {
      if (!account || !isConnected) return;

      try {
        const userDetails = await getUserDetails(account);
        // If profile is not completed, show the modal
        if (!userDetails.profileCompleted) {
          setShowProfileCompleteModal(true);
        }
      } catch (error) {
        console.error('Error checking profile completion:', error);
      }
    }

    checkProfileCompletion();
  }, [account, isConnected]);

  return (
    <main className="min-h-screen pb-20">
      <header className="relative z-50 px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => window.history.back()}
              className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center"
            >
              <i className="fas fa-arrow-left text-neon-blue"></i>
            </button>
            <div>
              <h1 className="text-xl font-orbitron font-bold text-neon-blue">Profile</h1>
              <p className="text-xs text-gray-400">Manage Your Account</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setIsEditMode(!isEditMode)}
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                isEditMode 
                  ? 'bg-red-500/20' 
                  : 'bg-electric-purple/20'
              }`}
            >
              <i className={`fas ${isEditMode ? 'fa-times text-red-400' : 'fa-edit text-electric-purple'} text-sm`}></i>
            </button>
          </div>
        </div>
      </header>

      <ProfileHeader />
      <PersonalInfo isEditMode={isEditMode} setIsEditMode={setIsEditMode} />
      <WalletInfo onShowQR={() => setShowQRModal(true)} />

      <QRModal 
        isOpen={showQRModal} 
        onClose={() => setShowQRModal(false)} 
      />
      <PasswordModal 
        isOpen={showPasswordModal} 
        onClose={() => setShowPasswordModal(false)} 
      />
      <ProfileCompleteModal
        isOpen={showProfileCompleteModal}
        onClose={() => {
          setShowProfileCompleteModal(false);
          setLocation('/dashboard');
        }}
        onSuccess={async () => {
          setShowProfileCompleteModal(false);
          
          // Wait for blockchain state to update
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Force a full page reload to ensure fresh state
          console.log('→ Redirecting to dashboard with fresh state');
          window.location.href = '/dashboard';
        }}
      />

      <BottomNav />
    </main>
  );
}
