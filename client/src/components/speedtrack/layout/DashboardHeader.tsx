import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getSpeedTrackReadOnly } from "@/lib/web3/contracts";
import MobileNav from "@/components/speedtrack/layout/MobileNav";

export default function DashboardHeader() {
  const [, setLocation] = useLocation();
  const { account, isConnected } = useWeb3();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkAdmin() {
      if (!account || !isConnected) return;
      
      try {
        const speedTrack = await getSpeedTrackReadOnly();
        const owner = await speedTrack.owner();
        setIsAdmin(owner.toLowerCase() === account.toLowerCase());
      } catch (error) {
        setIsAdmin(false);
      }
    }
    
    checkAdmin();
  }, [account, isConnected]);

  return (
    <>
      <header className="sticky top-0 z-50 px-4 md:px-6 lg:px-8 py-3 md:py-4 glass-panel backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[2px] shadow-neon">
              <div className="w-full h-full rounded-full bg-dark-primary flex items-center justify-center">
                <i className="fas fa-rocket text-neon-blue text-lg md:text-xl"></i>
              </div>
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-orbitron font-bold gradient-text">Speed Track</h1>
              <p className="text-[10px] md:text-xs text-gray-400 hidden sm:block">Web3 Racing Finance</p>
            </div>
          </div>
          
          {/* Desktop: Show all icons */}
          <div className="hidden md:flex items-center space-x-3">
            {isAdmin && (
              <button
                onClick={() => setLocation("/admin")}
                className="w-10 h-10 rounded-full glass-button flex items-center justify-center"
                title="Admin Panel"
              >
                <i className="fas fa-shield-alt text-green-400 text-sm"></i>
              </button>
            )}
            <button 
              onClick={() => window.location.href = '/profile'}
              className="w-10 h-10 rounded-full glass-button flex items-center justify-center"
              title="Profile Settings"
            >
              <i className="fas fa-user text-neon-blue text-sm"></i>
            </button>
          </div>

          {/* Mobile: Show only menu button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="min-w-[44px] min-h-[44px] rounded-xl glass-button flex items-center justify-center active:scale-95"
              aria-label="Open menu"
            >
              <i className="fas fa-bars text-neon-blue text-lg"></i>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <MobileNav isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
    </>
  );
}
