

import { useState, useEffect } from "react";
import { getLevelPercentages } from "@/lib/web3/rewards";
import { getNetworkLevels } from "@/lib/web3/referrals";
import { useWeb3 } from "@/lib/web3/Web3Context";

export default function CommissionStructure() {
  const { account } = useWeb3();
  const [levels, setLevels] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!account) {
        setIsLoading(false);
        return;
      }

      try {
        const [percentages, networkLevels] = await Promise.all([
          getLevelPercentages(),
          getNetworkLevels(account)
        ]);

        const levelData = percentages.map((percentage, index) => {
          const networkLevel = networkLevels.find(l => l.level === index + 1);
          const colors = ['neon-blue', 'electric-purple', 'green-400'];
          
          const tierNames = ['Direct Referrals', 'Second Tier', 'Third Tier', 'Fourth Tier', 'Fifth Tier', 'Sixth Tier', 'Seventh Tier', 'Eighth Tier', 'Ninth Tier', 'Tenth Tier', 'Eleventh Tier', 'Twelfth Tier'];
          const tierDescriptions = ['Your direct team members', 'Referrals of your referrals', 'Level 3 network', 'Level 4 network', 'Level 5 network', 'Level 6 network', 'Level 7 network', 'Level 8 network', 'Level 9 network', 'Level 10 network', 'Level 11 network', 'Level 12 network'];
          
          return {
            level: index + 1,
            name: `Level ${index + 1} - ${tierNames[index]}`,
            description: tierDescriptions[index],
            commission: `${percentage}%`,
            activeMembers: networkLevel?.users || 0,
            inactiveMembers: (networkLevel as any)?.inactiveUsers || 0,
            color: colors[index],
          };
        });

        setLevels(levelData);
      } catch (error) {
        console.error('Error fetching commission structure:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [account]);

  if (isLoading) {
    return (
      <section className="px-2 sm:px-4 mb-4 sm:mb-6">
        <h3 className="text-sm sm:text-lg font-orbitron font-bold mb-3 sm:mb-4">Commission Structure</h3>
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
          <div className="text-center text-gray-400">
            <i className="fas fa-spinner fa-spin text-xl sm:text-2xl mb-2"></i>
            <p className="text-sm sm:text-base">Loading commission structure...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-2 sm:px-4 mb-4 sm:mb-6">
      <h3 className="text-sm sm:text-lg font-orbitron font-bold mb-3 sm:mb-4">Commission Structure</h3>
      <div className="space-y-2 sm:space-y-3">
        {levels.map((level) => (
          <div
            key={level.level}
            className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-gray-700"
          >
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-${level.color}/20 flex items-center justify-center animate-[levelPulse_2s_ease-in-out_infinite] flex-shrink-0`}>
                  <span className={`text-xs font-bold text-${level.color}`}>L{level.level}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-xs sm:text-sm truncate">{level.name}</p>
                  <p className="text-xs text-gray-400 hidden sm:block">{level.description}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                <p className={`text-sm sm:text-lg font-bold text-${level.color}`}>{level.commission}</p>
                <p className="text-xs text-gray-400 hidden sm:block">Commission</p>
              </div>
            </div>
            <div className="bg-gray-800 rounded-lg p-2 sm:p-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-4">
                  <span className="text-green-400">
                    <i className="fas fa-check-circle mr-1"></i>
                    Active: {level.activeMembers}
                  </span>
                  <span className="text-gray-400">
                    <i className="fas fa-times-circle mr-1"></i>
                    Inactive: {level.inactiveMembers}
                  </span>
                </div>
                <span className={`text-${level.color} font-semibold`}>
                  Total: {level.activeMembers + level.inactiveMembers}
                </span>
              </div>
            </div>
          </div>
        ))}
{/* 
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-xl p-3 border border-gray-700/50">
          <div className="flex items-center justify-center space-x-2 text-gray-400">
            <i className="fas fa-ellipsis-h"></i>
            <span className="text-sm">Levels 4-10 available</span>
            <button className="text-neon-blue text-sm font-medium">View All</button>
          </div>
        </div> */}
      </div>
    </section>
  );
}
