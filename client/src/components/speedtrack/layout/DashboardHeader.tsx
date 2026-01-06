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
      <header className="sticky top-0 z-50 px-4 md:px-6 lg:px-8 py-3 md:py-4 backdrop-blur-xl bg-[#06080f]/80 border-b border-gray-800/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Logo with animated ring */}
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue opacity-50 blur-sm animate-pulse"></div>
              <div className="relative w-10 h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-r from-neon-blue to-electric-purple p-[2px]">
                <div className="w-full h-full rounded-full bg-[#0a0e1a] flex items-center justify-center">
                  <i className="fas fa-tachometer-alt text-neon-blue text-base md:text-lg"></i>
                </div>
              </div>
            </div>
            
            <div>
              <h1 className="text-lg md:text-xl font-orbitron font-bold">
                <span className="bg-gradient-to-r from-neon-blue via-electric-purple to-neon-blue bg-clip-text text-transparent">Speed Track</span>
              </h1>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
                <p className="text-[10px] text-gray-500 hidden sm:block">Connected to BSC</p>
              </div>
            </div>
          </div>
          
          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={() => setLocation("/admin")}
                className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center justify-center hover:bg-green-500/20 transition-all"
                title="Admin Panel"
              >
                <i className="fas fa-shield-alt text-green-400 text-sm"></i>
              </button>
            )}
            <button 
              onClick={() => window.location.href = '/profile'}
              className="w-10 h-10 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center hover:bg-gray-700/50 hover:border-neon-blue/30 transition-all"
              title="Profile Settings"
            >
              <i className="fas fa-user text-gray-400 hover:text-neon-blue text-sm transition-colors"></i>
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center active:scale-95 transition-transform"
              aria-label="Open menu"
            >
              <i className="fas fa-bars text-neon-blue text-lg"></i>
            </button>
          </div>
        </div>
      </header>

      <MobileNav isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
    </>
  );
}
