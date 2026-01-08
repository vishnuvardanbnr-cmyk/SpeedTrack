

import { useState } from "react";
import { Link } from "wouter";
import WalletButton from "@/components/speedtrack/web3/WalletButton";
import BalanceDisplay from "@/components/speedtrack/web3/BalanceDisplay";
import MobileNav from "@/components/speedtrack/layout/MobileNav";

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 px-4 md:px-6 py-3 bg-dark-primary/95 backdrop-blur-md border-b border-gray-800/50">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-blue/20 to-electric-purple/20 p-1 border border-neon-blue/30">
              <img 
                src="/favicon.png" 
                alt="SpeedTrack" 
                className="w-full h-full rounded object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm md:text-base font-orbitron font-bold text-neon-blue leading-tight">SpeedTrack</h1>
              <p className="text-[9px] text-gray-500 hidden sm:block">Web3 Racing Finance</p>
            </div>
          </Link>
          
          <div className="hidden md:flex items-center gap-2">
            <BalanceDisplay />
            <WalletButton />
          </div>

          <div className="flex md:hidden items-center gap-2">
            <WalletButton />
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="w-9 h-9 rounded-lg bg-gray-800/80 flex items-center justify-center transition-colors"
              aria-label="Open menu"
            >
              <i className="fas fa-bars text-neon-blue text-sm"></i>
            </button>
          </div>
        </div>
      </header>

      <MobileNav isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
    </>
  );
}
