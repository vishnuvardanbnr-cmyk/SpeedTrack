

import { useState, useEffect } from "react";
import { useWeb3 } from "@/lib/web3/Web3Context";
import { getRewardSummary } from "@/lib/web3/rewards";
import IncomeCard from "@/components/speedtrack/ui/IncomeCard";

interface IncomeBreakdownProps {
  filterType: string;
}

export default function IncomeBreakdown({ filterType }: IncomeBreakdownProps) {
  const { account, isConnected } = useWeb3();
  const [rewardData, setRewardData] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      if (!account || !isConnected) return;
      
      try {
        const data = await getRewardSummary(account);
        setRewardData(data);
      } catch (error) {
        console.error('Error fetching reward data:', error);
      }
    }

    fetchData();
  }, [account, isConnected]);

  const totalEarned = parseFloat(rewardData?.totalEarned || '0');
  const levelIncome = parseFloat(rewardData?.levelIncome || '0');
  const capitalReturned = parseFloat(rewardData?.capitalReturned || '0');
  const investedAmount = parseFloat(rewardData?.investedAmount || '0');
  
  const capitalProgress = investedAmount > 0 ? Math.min((capitalReturned / investedAmount) * 100, 100) : 0;
  const isCapitalComplete = capitalProgress >= 99.9 && investedAmount > 0;
  const roiStatus = isCapitalComplete ? "Stopped" : (investedAmount > 0 ? "Active" : "No Investment");

  const incomeTypes = [
    {
      title: "ROI Income",
      description: "Daily ROI earnings from investments",
      amount: `$${totalEarned.toFixed(2)}`,
      change: "+0.3% daily",
      icon: "fa-chart-line",
      color: "neon-blue",
      stats: [
        { label: "Daily Rate", value: "0.3%" },
        { label: "Total Earned", value: `$${totalEarned.toFixed(2)}` },
        { label: "Status", value: roiStatus },
      ],
      progressLabel: "Capital Return",
      progressValue: isCapitalComplete ? "Capital Returned" : `${capitalProgress.toFixed(0)}% Returned`,
      progressPercent: capitalProgress,
      actionLabel: "View ROI Details",
      badgeIcon: "fa-trending-up",
      badgeText: roiStatus,
    },
    {
      title: "Level Income",
      description: "Referral level commissions",
      amount: `$${levelIncome.toFixed(2)}`,
      change: "10 Levels",
      icon: "fa-layer-group",
      color: "electric-purple",
      stats: [
        { label: "Total Earned", value: `$${levelIncome.toFixed(2)}` },
        { label: "Levels", value: "10" },
        { label: "Status", value: "Active" },
      ],
      progressLabel: "Level Progress",
      progressValue: "10 Levels Active",
      progressPercent: 100,
      actionLabel: "View Team Structure",
      badgeIcon: "fa-users",
      badgeText: "Referrals",
    },
    {
      title: "Capital Return",
      description: "Auto-distributed capital refund",
      amount: `$${capitalReturned.toFixed(2)}`,
      change: "100% Target",
      icon: "fa-undo",
      color: "green-400",
      stats: [
        { label: "Returned", value: `$${capitalReturned.toFixed(2)}` },
        { label: "Invested", value: `$${investedAmount.toFixed(2)}` },
        { label: "Status", value: isCapitalComplete ? "Completed" : "In Progress" },
      ],
      progressLabel: "Return Progress",
      progressValue: isCapitalComplete ? "Fully Returned" : `${capitalProgress.toFixed(0)}% Returned`,
      progressPercent: capitalProgress,
      actionLabel: "View Transaction History",
      badgeIcon: "fa-chart-bar",
      badgeText: `$${capitalReturned.toFixed(2)} Returned`,
    },
    // {
    //   title: "Daily Rewards",
    //   description: "Daily bonus earnings",
    //   amount: "$1,329.70",
    //   change: "+12.1%",
    //   icon: "fa-gift",
    //   color: "yellow-400",
    //   stats: [
    //     { label: "Streak", value: "23" },
    //     { label: "Daily Avg", value: "$57.8" },
    //     { label: "Next Reward", value: "18h 42m" },
    //   ],
    //   progressLabel: "Reward Multiplier",
    //   progressValue: "2.3x Active",
    //   progressPercent: 66,
    //   actionLabel: "View Reward Calendar",
    //   badgeIcon: "fa-fire",
    //   badgeText: "23 Day Streak",
    // },
  ];

  const filteredTypes = filterType === "all" 
    ? incomeTypes 
    : incomeTypes.filter(type => type.title.toLowerCase().includes(filterType));

  return (
    <section className="px-2 sm:px-4 mb-4 sm:mb-6">
      <h3 className="text-sm sm:text-lg font-orbitron font-bold mb-3 sm:mb-4">Income Breakdown</h3>
      {filteredTypes.map((type, index) => (
        <IncomeCard key={index} {...type} />
      ))}
    </section>
  );
}
