

import { useState } from "react";
import IncomeSummary from "@/components/speedtrack/sections/income/IncomeSummary";
import IncomeBreakdown from "@/components/speedtrack/sections/income/IncomeBreakdown";
import RecentTransactions from "@/components/speedtrack/sections/income/RecentTransactions";
import PoolInvestmentBreakdown from "@/components/speedtrack/sections/PoolInvestmentBreakdown";
import BottomNav from "@/components/speedtrack/layout/BottomNav";

export default function IncomePage() {
  const [filterType, setFilterType] = useState("all");
  const [filterDate, setFilterDate] = useState("all");

  return (
    <main className="min-h-screen pb-20">
      <header className="relative z-50 px-2 sm:px-4 py-3 sm:py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
            <button
              onClick={() => window.history.back()}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0"
            >
              <i className="fas fa-arrow-left text-neon-blue text-xs sm:text-sm"></i>
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-sm sm:text-xl font-orbitron font-bold text-neon-blue truncate">Income Details</h1>
              <p className="text-xs text-gray-400 hidden xs:block">Comprehensive Earnings Overview</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-electric-purple/20 flex items-center justify-center">
              <i className="fas fa-download text-electric-purple text-xs sm:text-sm"></i>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neon-blue/20 flex items-center justify-center">
              <i className="fas fa-share text-neon-blue text-xs sm:text-sm"></i>
            </div>
          </div>
        </div>
      </header>

      <IncomeSummary />
      <IncomeBreakdown filterType={filterType} />
      {/* <PoolInvestmentBreakdown /> */}
      <RecentTransactions filterDate={filterDate} />

      <BottomNav />
    </main>
  );
}
