

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getUserDetails } from "@/lib/web3/activation";
import { getRewardSummary } from "@/lib/web3/rewards";

export default function ProfileHeader() {
  const { account, isConnected, isCorrectChain } = useWeb3();
  const [userData, setUserData] = useState<any>(null);
  const [rewardData, setRewardData] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      if (!account || !isConnected || !isCorrectChain) return;

      try {
        const [user, rewards] = await Promise.all([
          getUserDetails(account),
          getRewardSummary(account)
        ]);

        setUserData(user);
        setRewardData(rewards);
      } catch (error) {
        console.error("Failed to fetch profile data:", error);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [account, isConnected, isCorrectChain]);
  return (
    <section className="px-4 mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 text-center">
        <div className="relative inline-block mb-4">
          <div className="w-24 h-24 rounded-full mx-auto overflow-hidden border-4 border-neon-blue/50 animate-[avatarGlow_3s_ease-in-out_infinite] bg-gray-800 flex items-center justify-center">
            <i className="fas fa-user text-gray-500 text-4xl"></i>
          </div>
        </div>

        <h2 className="font-orbitron font-bold text-2xl text-neon-blue mb-2">
          {userData?.name || "User"}
        </h2>
        <p className="text-gray-400 text-sm mb-4">
          {userData?.isActivated ? "Active Member" : "Not Activated"}
        </p>

        <div className="flex items-center justify-center space-x-2">
          {userData?.isActivated && (
            <div className="flex items-center space-x-1 text-xs bg-green-500/20 text-green-400 px-3 py-1 rounded-full animate-[verificationPulse_3s_ease-in-out_infinite]">
              <i className="fas fa-shield-alt"></i>
              <span>Activated</span>
            </div>
          )}
          {userData?.isRootLeader && (
            <div className="flex items-center space-x-1 text-xs bg-electric-purple/20 text-electric-purple px-3 py-1 rounded-full">
              <i className="fas fa-crown"></i>
              <span>Root Leader</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
